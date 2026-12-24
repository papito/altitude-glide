// PROTOTYPE. Copies one Library out of the dev Altitude on this Mac, for the prototype to show.
// It only reads: the database session is read-only, and nothing is written under Altitude's data folder.
// Usage: npm run mine [-- "Library name"]. Run it again after importing more; it makes only what is missing.
import { execFile } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import qrcode from 'qrcode';
import sharp from 'sharp';

const run = promisify(execFile);
const data = path.join(process.env.ALTITUDE_DATA ?? path.join(os.homedir(), 'projects/altitude/data'), 'repositories');
// Outside the project folder: Expo's dev server gives any file inside it to the whole network.
const out = path.resolve(import.meta.dirname, '../../my-library');

async function rows(sql) {
  const { stdout } = await run('docker', ['exec', '-e', 'PGOPTIONS=-c default_transaction_read_only=on', 'altitude-core-postgres-dev',
    'psql', '-U', 'altitude', '-d', 'altitude', '-XAtc', `select row_to_json(x) from (${sql}) x`], { maxBuffer: 2 ** 30 });
  return stdout.split('\n').filter(Boolean).map((line) => JSON.parse(line));
}

const libraries = await rows(`select r.id, r.name, r.root_folder_id root, r.file_store_type store, count(a.id) assets from repository r
  left join asset a on a.repository_id = r.id and not a.is_recycled and a.is_pipeline_processed group by r.id order by count(a.id) desc`);
const library = process.argv[2] ? libraries.find((l) => l.name === process.argv[2]) : libraries[0];
if (!library) throw new Error(`No such Library. There are: ${libraries.map((l) => l.name).join(', ')}`);
if (library.store !== 'fs') throw new Error('The Library keeps its files in an object store, which this script does not read.');
const own = `repository_id = '${library.id}'`;

const [assets, folders, albums, people, locations] = await Promise.all([
  rows(`select a.id, a.width w, a.height h, a.mime_type mime, a.filename file, a.size_bytes size, a.is_triaged triaged, a.folder_id folder,
      a.duration_ms ms, a.edit_rev rev, coalesce(e.is_edited, false) edited, a.latitude lat, a.longitude lon,
      extract(epoch from a.original_created_at) * 1000 date, extract(epoch from a.created_at) * 1000 imported,
      m->>'device_model' camera, m->>'f_number' f, m->>'exposure_time' exposure, m->>'iso' iso, m->>'focal_length' focal,
      (select x.path || '/' || f.rel_path from external_file f join external_folder x on x.id = f.external_folder_id where f.asset_id = a.id limit 1) external,
      array(select album_id from album_asset where asset_id = a.id) albums,
      array(select location_id from location_asset where asset_id = a.id) locations,
      array(select distinct person_id from face where asset_id = a.id) people
    from asset a left join asset_edit e on e.asset_id = a.id cross join lateral (select a.public_metadata m) p
    where a.${own} and not a.is_recycled and a.is_pipeline_processed
    order by a.original_created_at desc nulls last, a.id`),
  rows(`select id, name, parent_id parent from folder where ${own} and not is_recycled and id <> '${library.root}' order by lower(name)`),
  rows(`select id, name from album where ${own} order by name_sort`),
  rows(`select id, name, cover_face_id face from person where ${own} and (num_of_faces >= 3 or is_named)
    and not is_hidden and not is_deleted and not is_bad_match order by is_named desc, num_of_faces desc`),
  rows(`select l.id, l.name, c.name "group" from location l left join location c on c.id = l.category_id
    where l.${own} and l.kind = 'location' order by c.name_sort nulls last, l.name_sort`),
]);

for (const dir of ['grid', 'full', 'face']) await mkdir(path.join(out, dir), { recursive: true });
await writeFile(path.join(out, '.gitignore'), '*\n');
if (!existsSync(path.join(out, 'code.txt'))) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  await writeFile(path.join(out, 'code.txt'), Array.from({ length: 10 }, () => letters[randomInt(letters.length)]).join(''), { mode: 0o600 });
}

const store = path.join(data, library.id);
const stored = (dir, id, end = '') => path.join(store, dir, id.slice(0, 2), id + end);
const originals = {};
const problems = [];

async function pictureOf(a) {
  if (a.edited && existsSync(stored('display', a.id, '.webp'))) return stored('display', a.id, '.webp');
  const file = a.external ?? stored('files', a.id);
  if (!a.mime.startsWith('video/')) return file;
  for (const at of ['1', '0']) {
    const { stdout } = await run('ffmpeg', ['-v', 'error', '-ss', at, '-i', file, '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'mjpeg', '-q:v', '2', '-'],
      { encoding: 'buffer', maxBuffer: 2 ** 28 });
    if (stdout.length) return stdout;
  }
  throw new Error('no frame');
}

/** The sizes decided in "Phone-size images and video": 360 and 1440 on the short edge, never enlarged. */
const scaled = (image, short, long = Infinity) => {
  const { width, height } = image;
  const k = Math.min(1, short / Math.min(width, height), long / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)), fit: 'fill' };
};

async function make(a) {
  const name = `${a.id}-${a.rev}`;
  const grid = path.join(out, 'grid', `${name}.webp`);
  const full = path.join(out, 'full', `${name}.jpg`);
  if (!existsSync(grid) || !existsSync(full)) {
    let picture;
    try {
      picture = await pictureOf(a);
      await sharp(picture).metadata();
    } catch (error) {
      problems.push(`${a.file}: ${error.message.split('\n')[0]}`);
      picture = stored('preview', a.id, '.webp');
    }
    const upright = sharp(picture, { failOn: 'none' }).rotate().keepIccProfile();
    const { autoOrient } = await sharp(picture).metadata();
    await upright.clone().resize(scaled(autoOrient, 1440, 3840)).flatten().jpeg({ quality: 80 }).toFile(full);
    await upright.clone().resize(scaled(autoOrient, 360)).webp({ quality: 80 }).toFile(grid);
  }
  const shown = await sharp(full).metadata();
  if (shown.width > shown.height !== a.w > a.h && shown.width !== shown.height) [a.w, a.h] = [a.h, a.w];
  const edited = a.edited && existsSync(stored('display', a.id, '.webp'));
  originals[a.id] = edited ? { file: stored('display', a.id, '.webp'), mime: 'image/webp' } : { file: a.external ?? stored('files', a.id), mime: a.mime };
  a.kind = a.mime.startsWith('video/') ? 'video' : a.mime === 'image/gif' ? 'animated' : 'photo';
  a.zoom = edited || ['image/jpeg', 'image/png'].includes(a.mime);
  for (const field of ['external', 'edited', 'mime']) delete a[field];
}

sharp.concurrency(1);
const queue = [...assets];
const failed = new Set();
let done = 0;
await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism() - 2) }, async () => {
  for (let a; (a = queue.shift()); ) {
    await make(a).catch((error) => {
      failed.add(a.id);
      problems.push(`${a.file}: left out, ${error.message.split('\n')[0]}`);
    });
    if (++done % 500 === 0) console.log(`${done} of ${assets.length}`);
  }
}));
await Promise.all(people.map(async (p) => {
  const file = p.face && stored('faces', p.face, '-display.png');
  if (!file || !existsSync(file)) return void (p.face = null);
  const target = path.join(out, 'face', `${p.face}.webp`);
  if (!existsSync(target)) await sharp(file).resize({ width: 360, height: 360, fit: 'cover', withoutEnlargement: true }).webp({ quality: 80 }).toFile(target);
}));

const shown = assets.filter((a) => !failed.has(a.id));
await writeFile(path.join(out, 'originals.json'), JSON.stringify(originals));
await writeFile(path.join(out, 'library.json'), JSON.stringify({ name: library.name, assets: shown, folders, albums, people, locations }));
console.log(`${library.name}: ${shown.length} photos and videos, ${folders.length} folders, ${albums.length} albums, ${people.length} people, ${locations.length} Locations`);
if (problems.length) console.log(`${problems.length} had a problem:\n${problems.slice(0, 20).join('\n')}`);

const lan = Object.values(os.networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal)?.address;
const link = `exp://${lan}:8081/--/?code=${await readFile(path.join(out, 'code.txt'), 'utf8')}`;
await qrcode.toFile(path.join(out, 'qr.png'), link, { width: 360, margin: 3 });
console.log(`Scan ${path.join(out, 'qr.png')} with the phone to open the prototype with your Library.`);
