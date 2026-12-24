import { useSyncExternalStore } from 'react';

export function createStore<T extends object>(state: T) {
  const listeners = new Set<() => void>();
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };
  return {
    get: () => state,
    set(patch: Partial<T>) {
      state = { ...state, ...patch };
      listeners.forEach((fn) => fn());
    },
    use: <V>(pick: (s: T) => V) => useSyncExternalStore(subscribe, () => pick(state), () => pick(state)),
  };
}
