import { createStore } from '@/store';

/** Every open question of the ticket, as options to flip between on the phone. */
export const options = {
  explore: { shelves: 'A · Shelves', segments: 'B · Segments', index: 'C · Index' },
  jump: { scrubber: 'A · Scrubber', calendar: 'B · Calendar', zoom: 'C · Years/Months/All' },
  details: { under: 'A · Under the photo', sheet: 'B · System sheet', caption: 'C · Caption' },
  shape: { crop: 'Squares', fit: 'Whole, in squares', justified: 'Own shape' },
  columns: { 2: '2', 3: '3', 4: '4', 5: '5', 7: '7' },
  gap: { 1: '1', 2: '2', 4: '4' },
  dates: { sticky: 'Sticky', inline: 'Scroll away', pill: 'Floating pill' },
  triage: { none: 'None', dot: 'Dot', label: 'Label' },
  palette: { altitude: 'Altitude gray', system: 'System' },
  scheme: { system: 'Phone', dark: 'Dark', light: 'Light' },
  engine: { flatlist: 'FlatList', flashlist: 'FlashList', legend: 'Legend List' },
  latency: { 0: '0', 200: '200', 1000: '1000' },
  hud: { off: 'Off', on: 'On' },
} as const;

export type Knob = keyof typeof options;
export type Knobs = { [K in Knob]: `${Extract<keyof (typeof options)[K], string | number>}` };

export const titles: Record<Knob, string> = {
  explore: 'Explore', jump: 'Jump to a date', details: 'Photo details', shape: 'Photo shape', columns: 'Columns',
  gap: 'Spacing', dates: 'Date headers', triage: 'Triaged mark', palette: 'Background', scheme: 'Theme',
  engine: 'List engine', latency: 'Server delay, ms', hud: 'Measurements',
};

export const knobs = createStore<Knobs>({
  explore: 'shelves', jump: 'calendar', details: 'under', shape: 'fit', columns: '4', gap: '2', dates: 'sticky',
  triage: 'dot', palette: 'altitude', scheme: 'system', engine: 'flatlist', latency: '200', hud: 'off',
});

export const values = <K extends Knob>(knob: K) =>
  Object.entries(options[knob]).map(([value, label]) => ({ value: value as Knobs[K], label: label as string }));

export function turn(knob: Knob, by: number) {
  const all = values(knob);
  const at = all.findIndex((o) => o.value === knobs.get()[knob]);
  knobs.set({ [knob]: all[(at + by + all.length) % all.length].value });
}

// So that a test page can set the options of each frame.
Object.assign(globalThis, { knobs });
