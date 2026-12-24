import type { PhotoList } from '@/data/library';

export type Row = { kind: 'top' | 'day' | 'photos'; day: number; start: number; count: number; y: number; height: number };
export type Rect = { x: number; y: number; width: number; height: number };
export type Layout = {
  rows: Row[]; dayY: number[]; height: number; width: number; gap: number; cell: number; dayHeight: number; shape: 'crop' | 'fit' | 'justified';
  list: PhotoList;
};

type Options = { width: number; columns: number; gap: number; shape: Layout['shape']; dayHeight: number; topHeight: number };

/**
 * Places every row before a single photo is loaded. Squares need only the Day list's counts. "justified" also needs
 * each photo's shape, which the Day list doesn't carry: the prototype cheats by reading it from the sample Library.
 */
export function buildLayout(list: PhotoList, { width, columns, gap, shape, dayHeight, topHeight }: Options): Layout {
  const rows: Row[] = [];
  const dayY: number[] = [];
  const cell = (width - gap * (columns - 1)) / columns;
  let y = 0;
  const add = (kind: Row['kind'], day: number, start: number, count: number, height: number) => {
    rows.push({ kind, day, start, count, y, height });
    y += height;
  };
  if (topHeight) add('top', 0, 0, 0, topHeight);
  list.days.forEach((day, d) => {
    dayY.push(y);
    if (list.dated) add('day', d, day.start, 0, dayHeight);
    const end = day.start + day.count;
    if (shape !== 'justified') {
      for (let s = day.start; s < end; s += columns) add('photos', d, s, Math.min(columns, end - s), cell + gap);
      return;
    }
    for (let s = day.start, sum = 0, n = 0; s + n < end; ) {
      sum += aspect(list, s + n++);
      const height = (width - gap * (n - 1)) / sum;
      if (height <= cell * 1.15 || s + n === end) {
        add('photos', d, s, n, Math.min(height, cell * 1.15) + gap);
        s += n;
        sum = n = 0;
      }
    }
  });
  return { rows, dayY, height: y, width, gap, cell, dayHeight, shape, list };
}

export function aspect(list: PhotoList, pos: number) {
  const { width, height } = list.asset(pos);
  return width / height;
}

function lastAtMost(length: number, value: (i: number) => number, target: number) {
  let low = 0;
  let high = length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (value(mid) <= target) low = mid;
    else high = mid - 1;
  }
  return low;
}
export const rowAt = (l: Layout, y: number) => lastAtMost(l.rows.length, (i) => l.rows[i].y, y);
export const dayAt = (l: Layout, y: number) => lastAtMost(l.dayY.length, (i) => l.dayY[i], y);
export const rowOf = (l: Layout, pos: number) => l.rows[lastAtMost(l.rows.length, (i) => l.rows[i].start, pos)];

/** Where a photo is in the list's content, whether or not it is mounted. */
export function rectOf(l: Layout, pos: number): Rect {
  const row = rowOf(l, pos);
  const height = row.height - l.gap;
  if (l.shape !== 'justified') return { x: (pos - row.start) * (l.cell + l.gap), y: row.y, width: l.cell, height: l.cell };
  let x = 0;
  for (let p = row.start; p < pos; p++) x += aspect(l.list, p) * height + l.gap;
  return { x, y: row.y, width: aspect(l.list, pos) * height, height };
}
