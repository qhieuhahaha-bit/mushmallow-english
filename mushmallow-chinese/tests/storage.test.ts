import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_SETTINGS, parseSettings } from "@/lib/settings";
import { createPersistentStore } from "@/lib/storage";

const parse = (saved: unknown) => (typeof saved === "number" ? saved : 0);

beforeEach(() => localStorage.clear());

describe("createPersistentStore", () => {
  it("saves, notifies, and is read back by a new store", () => {
    const store = createPersistentStore("k", parse);
    const listener = vi.fn();
    store.subscribe(listener);
    store.set((n) => n + 5);
    expect(listener).toHaveBeenCalledOnce();
    expect(createPersistentStore("k", parse).get()).toBe(5);
  });

  it("falls back when the saved text is damaged", () => {
    localStorage.setItem("k", "{oops");
    expect(createPersistentStore("k", parse).get()).toBe(0);
  });

  it("picks up a change made in another tab", () => {
    const store = createPersistentStore("k", parse);
    store.subscribe(() => {});
    expect(store.get()).toBe(0);
    localStorage.setItem("k", "9");
    window.dispatchEvent(new StorageEvent("storage", { key: "k" }));
    expect(store.get()).toBe(9);
  });
});

describe("parseSettings", () => {
  it("keeps valid fields and repairs the rest", () => {
    expect(parseSettings({ showPinyin: false, speechRate: 9 })).toEqual({ showPinyin: false, speechRate: 1 });
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
  });
});
