import type { PhotoList } from '@/data/library';
import type { Rect } from '@/grid/layout';
import { createStore } from '@/store';

/** The grid behind the viewer: where a photo's cell is in the window, scrolling so that it can be seen, and sending a screen reader to it. */
export type Behind = { rect: (pos: number) => Rect; reveal: (pos: number) => void; focus: (pos: number) => void };
export type Entry = { id: number; list: PhotoList; pos: number; behind: Behind; opened: boolean };

let next = 1;
/** Opening a Person from a photo hides that photo until the user comes back, so photos stack up. */
export const viewers = createStore({ stack: [] as Entry[], hidden: false });

export const openViewer = (list: PhotoList, pos: number, behind: Behind) =>
  viewers.set({ stack: [...viewers.get().stack, { id: next++, list, pos, behind, opened: false }], hidden: false });
export const closeViewer = () => {
  const stack = viewers.get().stack.slice(0, -1);
  viewers.set({ stack, hidden: stack.length > 0 });
};
export const hideViewer = () => viewers.set({ hidden: true });
export const resumeViewer = () => viewers.set({ hidden: false });
