import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { knobs } from '@/proto/knobs';
import { createStore } from '@/store';
import samples from './samples.json';

const TOTAL = 50_000;
const UNDATED = 180;
const MAX_PAGE = 500;
const DAY_MS = 86_400_000;
const NEWEST = Date.UTC(2026, 11, 22);

/** The same number for the same input, from 0 to 1. */
function hash(n: number, salt = 0) {
  let t = (n + salt * 7919 + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export type Day = { date: number | null; start: number; count: number };
export type Asset = {
  id: number; width: number; height: number; kind: 'photo' | 'video' | 'animated'; triaged: boolean; date: number | null;
  ms: number; zoom: boolean; file: (kind: ImageKind) => string;
};
export type ImageKind = 'grid' | 'full' | 'original';
export type Source = { uri: string; headers: Record<string, string> };
export type ListKind = 'library' | 'folder' | 'album' | 'person' | 'location' | 'search';
export type PhotoList = {
  key: string; title: string; count: number; days: Day[]; dated: boolean;
  asset: (pos: number) => Asset;
  loaded: Uint8Array; listeners: Set<() => void>;
};

const devServer = Constants.expoConfig?.hostUri;
const saved = () => new File(Paths.cache, 'photo-server.txt');
/** A release build has no dev server of its own. Its photos still come from the one on the Mac, at an address that is typed in. */
export const asksForPhotoServer = Platform.OS !== 'web' && !devServer;
let host = devServer ?? (asksForPhotoServer && saved().exists ? saved().textSync() : '');
export const photoServer = () => host;
const origin = () => (Platform.OS === 'web' ? '' : `http://${host}`);
const stock = (path: string): Source => ({ uri: `${origin()}/photos/${path}`, headers: { Authorization: 'Bearer prototype' } });

export type Item = { id: string; name: string; group?: string; cover?: Source; count: number; ids: () => number[] };
export type Folder = Item & { children: Item[] };
export type Facts = { people: Item[]; locations: Item[]; folder?: Item; albums: Item[]; size: string; rows: [string, string][] };
export type Library = {
  name: string; total: number; days: Day[]; dayOf: Int32Array; asset: (id: number) => Asset; source: (kind: ImageKind, a: Asset) => Source;
  folders: Folder[]; albums: Item[]; people: Item[]; locations: Item[]; facts: (a: Asset) => Facts;
};

const cache = new Map<string, PhotoList>();
const itemsOf = (l: Library): Record<'folder' | 'album' | 'person' | 'location', Item[]> => ({
  folder: l.folders.flatMap((f) => [f, ...f.children]), album: l.albums, person: l.people, location: l.locations,
});

function build(key: string, title: string, ids: number[] | null, dated = true): PhotoList {
  const { total, days: libraryDays, dayOf, asset } = library();
  const count = ids ? ids.length : total;
  let days = libraryDays;
  if (!dated) days = [{ date: null, start: 0, count }];
  else if (ids) {
    days = [];
    let last = -1;
    ids.forEach((id, pos) => {
      if (dayOf[id] !== last) days.push({ date: libraryDays[(last = dayOf[id])].date, start: pos, count: 0 });
      days[days.length - 1].count++;
    });
  }
  return {
    key, title, count, days, dated, asset: (pos) => asset(ids ? ids[pos] : pos),
    loaded: new Uint8Array(days.length), listeners: new Set(),
  };
}

function makeUp(): Library {
  const days: Day[] = [];
  const dayOf = new Int32Array(TOTAL);
  for (let back = 0, start = 0; start < TOTAL; back++) {
    const room = TOTAL - UNDATED - start;
    if (room <= 0) {
      days.push({ date: null, start, count: UNDATED });
      dayOf.fill(days.length - 1, start);
      break;
    }
    if (back > 0 && hash(back) > 0.49) continue;
    const busy = hash(back, 1) < 0.03 ? 9 : 1;
    const count = Math.min(room, 1 + Math.floor(-Math.log(1 - hash(back, 2)) * 11 * busy));
    dayOf.fill(days.length, start, start + count);
    days.push({ date: NEWEST - back * DAY_MS, start, count });
    start += count;
  }

  const asset = (id: number): Asset => {
    const day = days[dayOf[id]];
    const video = hash(id, 3) < 0.04;
    // 73 shares no factor with 201, so a photo comes back only 201 cells later.
    const sample = video ? samples.videos[id % samples.videos.length] : (id * 73) % samples.shapes.length;
    const [width, height] = samples.shapes[sample];
    return {
      id, width, height, kind: video ? 'video' : 'photo', ms: 8000, zoom: true,
      triaged: id < 40 ? hash(id, 4) < 0.5 : hash(id, 4) < 0.01,
      date: day.date === null ? null : day.date + (22 - (14 * (id - day.start)) / day.count) * 3_600_000,
      // The query makes each asset's address its own, so nothing comes from the cache that wouldn't with real photos.
      file: (kind) => (kind === 'original' && video ? `video/${sample}.mp4` : `${kind}/${sample}.${kind === 'grid' ? 'webp' : 'jpg'}`) + `?asset=${id}`,
    };
  };
  const source = (kind: ImageKind, a: Asset) => stock(a.file(kind));

  const range = (from: number, to: number, keep: (id: number) => boolean) => {
    const ids = [];
    for (let id = Math.max(0, Math.floor(from)); id < Math.min(TOTAL, to); id++) if (keep(id)) ids.push(id);
    return ids;
  };
  const item = (id: string, name: string, from: number, size: number, share = 1, group?: string): Item => ({
    id, name, group, cover: source('grid', asset(Math.floor(from) + 3)), count: Math.floor(size * share),
    ids: () => range(from, from + size, (n) => share === 1 || hash(n, from) < share),
  });

  const folders: Folder[] = [
    { ...item('f1', '2026', 0, 4200), children: [item('f1a', 'Autumn in the park', 300, 420), item('f1b', 'Car show', 1300, 260), item('f1c', 'Studio portraits', 2200, 610)] },
    { ...item('f2', '2025', 4200, 5100), children: [item('f2a', 'Car show', 5000, 300), item('f2b', 'Coast', 6100, 820)] },
    { ...item('f3', '2024', 9300, 4700), children: [item('f3a', 'Mexico', 9900, 1240)] },
    { ...item('f4', 'Family', 14000, 9000, 0.4), children: [item('f4a', 'Birthdays', 14400, 700), item('f4b', 'Scans', 19000, 1500), item('f4c', 'Summer house', 21000, 900)] },
    { ...item('f5', 'Work', 23000, 6000, 0.5), children: [] },
    { ...item('f6', 'Vintage cars', 29000, 5000, 0.3), children: [] },
    { ...item('f7', 'Old phone', 34000, 8000), children: [] },
    { ...item('f8', 'Unsorted', 42000, 3000), children: [] },
  ];
  const albums = ['Best of 2026', 'Grandma turns 80', 'Weekend hikes', 'Chess nights', 'Mexico, short version', 'Band rehearsals',
    'For the frame', 'Garden', 'New office', 'Street musicians', 'Car show favorites', 'Autumn leaves', 'Picnics', 'Cooking', 'Black and white',
    'Runners', 'Friends at the beach', 'Portraits to print', 'Museum trips', 'House renovation', 'Old scans to sort', 'Christmas cards'].map((name, n) =>
    item(`a${n}`, name, 200 + n * 1900, 1200, 0.05 + hash(n, 9) * 0.4));
  const names = ['Anna', 'Boris', 'Carmen', 'Daniel', 'Elena', 'Farid', 'Grace', 'Hugo', 'Irina', 'James', 'Keiko', 'Liam', 'Maria', 'Nadia', 'Oscar',
    'Priya', 'Quentin', 'Rosa', 'Stefan', 'Tamara', 'Uma', 'Viktor', 'Wendy', 'Ximena', 'Yusuf', 'Zoe', 'Aunt Lucia', 'Grandpa Joe', 'Dr. Meyer', 'Coach Lin'];
  const people = samples.faces.map((sample, n) => ({
    ...item(`p${n}`, names[n] ?? `Unknown ${n * 7}`, n * 300, 30_000, Math.max(0.0005, 0.03 / (1 + n * 0.4))), cover: stock(`face/${sample}.webp`),
  }));
  const locations = [['Home', 'Lisbon'], ['Office', 'Lisbon'], ['Botanical garden', 'Lisbon'], ['Riverside', 'Lisbon'], ['Oaxaca', 'Mexico'], ['Mérida', 'Mexico'],
    ['Tulum beach', 'Mexico'], ['Summer house', 'Family'], ['Grandma’s', 'Family'], ['Galata', 'Istanbul'], ['Kadıköy', 'Istanbul'], ['Lake cabin', ''], ['Airport', '']]
    .map(([name, group], n) => item(`l${n}`, name, 500 + n * 3100, 2600, 0.1 + hash(n, 12) * 0.3, group || undefined));

  /** Always the same made-up details for the same photo. */
  const facts = (a: Asset): Facts => ({
    people: Array.from({ length: [0, 1, 2, 3, 7][a.id % 5] }, (_, i) => people[(a.id * 7 + i * 11) % people.length]),
    locations: [locations[a.id % locations.length]], folder: folders[a.id % folders.length],
    albums: a.id % 3 ? [albums[a.id % albums.length], albums[(a.id + 5) % albums.length]] : [], size: '5.2 MB',
    rows: [['File', `IMG_${String(a.id).padStart(5, '0')}.jpg`], ['Dimensions', `${a.width * 2} × ${a.height * 2} px`], ['Size', '5.2 MB'],
      ['Camera', 'Apple iPhone 15 Pro'], ['Exposure', '1/120 s · f/1.8 · ISO 64 · 24 mm'], ['Position', '38.71667, -9.13333'], ['Date Imported', 'Tue, Dec 22, 2026']],
  });
  return { name: 'Family Library', total: TOTAL, days, dayOf, asset, source, folders, albums, people, locations, facts };
}

type Row = { id: string; name: string };
type Exported = {
  name: string; folders: (Row & { parent: string })[]; albums: Row[]; people: (Row & { face: string | null })[]; locations: (Row & { group: string | null })[];
  assets: {
    id: string; w: number; h: number; file: string; size: number; triaged: boolean; folder: string | null; ms: number | null; rev: number;
    lat: number | null; lon: number | null; date: number | null; imported: number; camera: string | null; f: string | null; exposure: string | null;
    iso: string | null; focal: string | null; albums: string[]; locations: string[]; people: string[]; kind: Asset['kind']; zoom: boolean;
  }[];
};

/** The Library that tools/export-mine.mjs copied out of Altitude. */
function fromExport(data: Exported, code: string): Library {
  const own = (path: string): Source => ({ uri: `${origin()}/mine/${path}`, headers: { Authorization: `Bearer ${code}` } });
  const days: Day[] = [];
  const dayOf = new Int32Array(data.assets.length);
  data.assets.forEach(({ date }, i) => {
    const day = date === null ? null : Math.floor(date / DAY_MS) * DAY_MS;
    if (!days.length || days[days.length - 1].date !== day) days.push({ date: day, start: i, count: 0 });
    days[days.length - 1].count++;
    dayOf[i] = days.length - 1;
  });
  const asset = (id: number): Asset => {
    const a = data.assets[id];
    return {
      id, width: a.w || 1, height: a.h || 1, kind: a.kind, triaged: a.triaged, date: a.date, ms: a.ms ?? 0, zoom: a.zoom,
      file: (kind) => (kind === 'original' || (kind === 'full' && a.kind === 'animated') ? `original/${a.id}?rev=${a.rev}` : `${kind}/${a.id}-${a.rev}.${kind === 'grid' ? 'webp' : 'jpg'}`),
    };
  };
  const source = (kind: ImageKind, a: Asset) => own(a.file(kind));
  const items = (rows: Row[], of: (a: Exported['assets'][number]) => string[]) => {
    const found = new Map<string, number[]>(rows.map((r) => [r.id, []]));
    data.assets.forEach((a, i) => of(a).forEach((id) => found.get(id)?.push(i)));
    return rows.map((r): Item => {
      const ids = found.get(r.id)!;
      return { id: r.id, name: r.name, count: ids.length, ids: () => ids, cover: ids.length ? source('grid', asset(ids[0])) : undefined };
    });
  };
  const parents = new Map(data.folders.map((f) => [f.id, f.parent]));
  const lineage = (id: string | null) => {
    const all: string[] = [];
    for (let at = id; at && parents.has(at); at = parents.get(at)!) all.push(at);
    return all;
  };
  const flat = items(data.folders, (a) => lineage(a.folder));
  const childrenOf = (id: string) => flat.filter((f) => parents.get(f.id) === id);
  const folders = flat.map((f): Folder => ({ ...f, children: childrenOf(f.id) }));
  const albums = items(data.albums, (a) => a.albums);
  const people = items(data.people, (a) => a.people).map((p, i) => ({ ...p, cover: data.people[i].face ? own(`face/${data.people[i].face}.webp`) : undefined }));
  const locations = items(data.locations, (a) => a.locations).map((l, i) => ({ ...l, group: data.locations[i].group ?? undefined }));
  const facts = ({ id }: Asset): Facts => {
    const a = data.assets[id];
    const size = a.size > 1e6 ? `${(a.size / 1e6).toFixed(1)} MB` : `${Math.ceil(a.size / 1e3)} KB`;
    const exposure = [a.exposure, a.f, a.iso && `ISO ${a.iso}`, a.focal].filter(Boolean).join(' · ');
    const rows: [string, string | null][] = [['File', a.file], ['Dimensions', `${a.w} × ${a.h} px`], ['Size', size], ['Camera', a.camera], ['Exposure', exposure],
      ['Position', a.lat === null ? null : `${a.lat.toFixed(5)}, ${a.lon!.toFixed(5)}`], ['Date Imported', formatDay(a.imported)]];
    return {
      people: people.filter((p) => a.people.includes(p.id)), locations: locations.filter((l) => a.locations.includes(l.id)),
      folder: folders.find((f) => f.id === a.folder), albums: albums.filter((x) => a.albums.includes(x.id)), size,
      rows: rows.filter((r): r is [string, string] => !!r[1]),
    };
  };
  return { name: data.name, total: data.assets.length, days, dayOf, asset, source, folders, albums, people, locations, facts };
}

/** `version` changes with the Library shown, so that screens start over. */
export const libraries = createStore({ madeUp: makeUp(), mine: null as Library | null, showing: 'madeUp' as 'madeUp' | 'mine', version: 0 });
export const library = () => libraries.get()[libraries.get().showing]!;
export const useLibrary = () => libraries.use((l) => l[l.showing]!);
/** Folders at the top, without those that another folder holds. */
export const topFolders = (l: Library) => l.folders.filter((f) => !l.folders.some((p) => p.children.some((c) => c.id === f.id)));

export function showLibrary(showing: 'madeUp' | 'mine') {
  cache.clear();
  libraries.set({ showing, version: libraries.get().version + 1 });
}

export function setPhotoServer(address: string) {
  host = address.trim().replace(/^\w+:\/\//, '').replace(/\/+$/, '');
  saved().writeSync(host);
  // The made-up Library holds the addresses of its covers, so it is made again.
  libraries.set({ madeUp: makeUp() });
  showLibrary('madeUp');
}

/** Asks the dev server for the exported Library. Returns what went wrong, or null. */
export async function loadMine(code: string): Promise<string | null> {
  try {
    const answer = await fetch(`${origin()}/mine/library.json`, { headers: { Authorization: `Bearer ${code}` } });
    if (answer.status === 401) return 'The code is wrong, or nothing has been exported yet.';
    if (!answer.ok) return `The server answered ${answer.status}.`;
    libraries.set({ mine: fromExport(await answer.json(), code) });
    showLibrary('mine');
    return null;
  } catch (error) {
    return `Can't reach the server: ${error}`;
  }
}

export function getList(kind: ListKind, id = ''): PhotoList {
  const key = `${kind}/${id}`;
  let list = cache.get(key);
  if (!list) {
    if (kind === 'library') list = build(key, library().name, null);
    else if (kind === 'search') list = build(key, id, Array.from({ length: library().total }, (_, n) => n).filter((n) => hash(n, id.length + id.charCodeAt(0)) < Math.max(0.004, 20 / library().total)), false);
    else {
      const found = itemsOf(library())[kind].find((i) => i.id === id)!;
      list = build(key, found.name, found.ids());
    }
    cache.set(key, list);
  }
  return list;
}

/** Stands in for the photos route: asks for the days near the screen, at most 500 photos at a time. */
export function loadDays(list: PhotoList, from: number, to: number) {
  let page: number[] = [];
  let size = 0;
  const send = () => {
    const days = page;
    page = [];
    size = 0;
    if (!days.length) return;
    days.forEach((d) => (list.loaded[d] = 1));
    const delay = Number(knobs.get().latency);
    setTimeout(() => {
      days.forEach((d) => (list.loaded[d] = 2));
      list.listeners.forEach((fn) => fn());
    }, delay * (0.75 + Math.random() / 2));
  };
  for (let d = Math.max(0, from); d <= Math.min(list.days.length - 1, to); d++) {
    if (list.loaded[d]) continue;
    if (size + list.days[d].count > MAX_PAGE) send();
    page.push(d);
    size += list.days[d].count;
  }
  send();
}

export const useLoaded = (list: PhotoList, day: number) =>
  useSyncExternalStore((fn) => (list.listeners.add(fn), () => list.listeners.delete(fn)), () => list.loaded[day] === 2);

export const source = (kind: ImageKind, a: Asset) => library().source(kind, a);

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (m: number) => months[m];
export function formatDay(date: number | null) {
  if (date === null) return 'No date';
  const d = new Date(date);
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()];
  return `${weekday}, ${months[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
export function formatMonth(date: number | null) {
  if (date === null) return 'No date';
  const d = new Date(date);
  return `${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export const formatLength = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.round(ms / 1000) % 60).padStart(2, '0')}`;
export const formatTime = (date: number) => new Date(date).toISOString().slice(11, 16);
