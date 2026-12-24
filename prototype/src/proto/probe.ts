import type { Row } from '@/grid/layout';
import { createStore } from '@/store';

/** What the measurements overlay shows. */
export const stats = createStore({ rows: 0, height: 0, offset: 0, day: '', mounted: 0, loadedDays: 0, days: 0, result: '' });

let waiting: { y: number; started: number; row?: number; done: (r: { row: number; image: number }) => void } | null = null;
let mounted = 0;

export const probe = {
  mount: () => {
    stats.get().mounted = ++mounted;
    return () => void (stats.get().mounted = --mounted);
  },
  rowShown(row: Row) {
    if (waiting && waiting.row === undefined && row.y <= waiting.y && row.y + row.height > waiting.y) waiting.row = performance.now() - waiting.started;
  },
  imageShown(row: Row) {
    if (waiting?.row === undefined || row.y > waiting.y || row.y + row.height <= waiting.y) return;
    waiting.done({ row: waiting.row, image: performance.now() - waiting.started });
    waiting = null;
  },
  /** Resolves with the time until the row at `y` was mounted, and until its first image showed. */
  jump: (y: number, scroll: () => void) =>
    new Promise<{ row: number; image: number }>((done) => {
      const own = (waiting = { y, started: performance.now(), done });
      setTimeout(() => {
        if (waiting !== own) return;
        waiting = null;
        done({ row: -1, image: -1 });
      }, 1500);
      scroll();
    }),
};
