import { useSyncExternalStore } from "react";

export interface PersistentStore<T> {
  get: () => T;
  set: (update: (current: T) => T) => void;
  subscribe: (listener: () => void) => () => void;
}

/**
 * A small localStorage-backed store. `parse` receives whatever was saved (or undefined)
 * and must return a valid value, so damaged or outdated data can never break a page.
 * When storage is blocked, the value still works in memory until the tab closes.
 */
export function createPersistentStore<T>(key: string, parse: (saved: unknown) => T): PersistentStore<T> {
  const listeners = new Set<() => void>();
  let cache: { value: T } | null = null;

  const read = (): T => {
    let saved: unknown;
    try {
      const raw = localStorage.getItem(key);
      saved = raw === null ? undefined : JSON.parse(raw);
    } catch {
      saved = undefined;
    }
    return parse(saved);
  };

  // Cached because useSyncExternalStore needs the same reference until something changes.
  const get = () => (cache ??= { value: read() }).value;
  const notify = () => listeners.forEach((listener) => listener());

  const onStorage = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    cache = null;
    notify();
  };

  return {
    get,
    set(update) {
      cache = { value: update(get()) };
      try {
        localStorage.setItem(key, JSON.stringify(cache.value));
      } catch {
        /* storage blocked or full: keep the in-memory value */
      }
      notify();
    },
    subscribe(listener) {
      if (listeners.size === 0) window.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
  };
}

/** Read a store in a component. `serverValue` is used for the prerendered HTML and must be a constant. */
export function useStore<T>(store: PersistentStore<T>, serverValue: T): T {
  return useSyncExternalStore(store.subscribe, store.get, () => serverValue);
}

/** Like `useStore`, but null until the page is hydrated, so saved numbers never flash as zero. */
export function useStoredValue<T>(store: PersistentStore<T>): T | null {
  return useSyncExternalStore<T | null>(store.subscribe, store.get, () => null);
}
