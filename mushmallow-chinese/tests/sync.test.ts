import { beforeEach, describe, expect, it } from "vitest";

import { canonical, mergeProgress } from "@/lib/merge";
import { parseProgress, progressStore } from "@/lib/progress";
import { ownerStore, switchOwner, syncProgress, type ProgressBackend } from "@/lib/sync";
import type { ProgressState, SrsCard } from "@/types/progress";

const state = (value: Partial<ProgressState>) => parseProgress(value);
const card = (change: Partial<SrsCard>): SrsCard => ({
  wordId: "w",
  ease: 2.5,
  intervalDays: 0,
  repetitions: 0,
  lapses: 0,
  due: "2026-12-01",
  lastReviewed: null,
  ...change,
});

const phone = state({
  lastPath: "/hsk/1/2",
  lastPathAt: "2026-12-03T00:00:00Z",
  foundation: ["pinyin", "thanh-dieu"],
  foundationChangedAt: { pinyin: "2026-12-01T00:00:00Z" },
  units: {
    u1: { lastTab: "grammar", completedTabs: ["grammar", "words"], bestScore: 60, openedAt: "2026-12-02T00:00:00Z" },
  },
  cards: { a: card({ lastReviewed: "2026-12-05T10:00:00Z", due: "2026-12-09" }), b: card({}) },
  activeDays: ["2026-12-05", "2026-12-01"],
  exams: [{ examId: "e", finishedAt: "2026-12-04T00:00:00Z", correct: 5, total: 10 }],
});
const laptop = state({
  lastPath: "/hsk",
  lastPathAt: "2026-12-02T00:00:00Z",
  foundation: [],
  foundationChangedAt: { pinyin: "2026-12-02T00:00:00Z" },
  units: {
    u1: { lastTab: "words", completedTabs: ["writing"], bestScore: 90, openedAt: "2026-12-01T00:00:00Z" },
    u2: { lastTab: "words", completedTabs: [], bestScore: null },
  },
  cards: { a: card({ lastReviewed: "2026-12-05T09:00:00Z", due: "2026-12-05" }), c: card({}) },
  activeDays: ["2026-12-02", "2026-12-05"],
  exams: [
    { examId: "e", finishedAt: "2026-12-04T00:00:00Z", correct: 7, total: 12, savedAt: "2026-12-04T01:00:00Z" },
    { examId: "e", finishedAt: "2026-12-01T00:00:00Z", correct: 1, total: 10 },
  ],
});

describe("mergeProgress", () => {
  const merged = mergeProgress(phone, laptop);

  it("keeps what was learnt on both devices", () => {
    expect(merged.units.u1).toMatchObject({ completedTabs: ["words", "writing", "grammar"], bestScore: 90 });
    expect(Object.keys(merged.units).sort()).toEqual(["u1", "u2"]);
    expect(Object.keys(merged.cards).sort()).toEqual(["a", "b", "c"]);
    expect(merged.activeDays).toEqual(["2026-12-01", "2026-12-02", "2026-12-05"]);
    expect(merged.exams.map((exam) => exam.correct)).toEqual([1, 7]);
  });

  it("lets the last change win where both cannot be true", () => {
    expect(merged.lastPath).toBe("/hsk/1/2");
    expect(merged.units.u1?.lastTab).toBe("grammar");
    expect(merged.cards.a?.due).toBe("2026-12-09");
    // Unticked on the laptop after it was ticked on the phone.
    expect(merged.foundation).toEqual(["thanh-dieu"]);
  });

  it("gives the same result in any order and when repeated", () => {
    expect(canonical(mergeProgress(laptop, phone))).toBe(canonical(merged));
    expect(canonical(mergeProgress(merged, laptop))).toBe(canonical(merged));
    expect(canonical(mergeProgress(merged, merged))).toBe(canonical(merged));
    expect(canonical(mergeProgress(state({}), merged))).toBe(canonical(merged));
  });
});

/** One row, like the table on the server. `beforeWrite` runs between a read and the write after it. */
function fakeServer(saved: ProgressState | null = null, beforeWrite = () => {}) {
  const server = { row: saved && { data: saved as unknown, revision: 1 }, writes: 0, beforeWrite };
  const write = (data: ProgressState, expected: number) => {
    server.beforeWrite();
    if ((server.row?.revision ?? 0) !== expected) return false;
    server.row = { data: structuredClone(data), revision: expected + 1 };
    server.writes++;
    return true;
  };
  const backend: ProgressBackend = {
    read: async () => server.row,
    insert: async (data) => write(data, 0),
    update: async (data, revision) => write(data, revision),
  };
  return { server, backend };
}

describe("syncProgress", () => {
  beforeEach(() => {
    localStorage.clear();
    progressStore.set(() => phone);
    ownerStore.set(() => null);
    switchOwner("me");
  });

  it("uploads to a new account, then stays quiet", async () => {
    const { server, backend } = fakeServer();
    await syncProgress(backend, "me");
    await syncProgress(backend, "me");
    expect(server.writes).toBe(1);
    expect(canonical(server.row?.data)).toBe(canonical(mergeProgress(phone, phone)));
  });

  it("brings both sides to the merged state", async () => {
    const { server, backend } = fakeServer(laptop);
    await syncProgress(backend, "me");
    const expected = canonical(mergeProgress(phone, laptop));
    expect(canonical(server.row?.data)).toBe(expected);
    expect(canonical(progressStore.get())).toBe(expected);
  });

  it("merges again when another device saves in between", async () => {
    const { server, backend } = fakeServer(state({}));
    server.beforeWrite = () => {
      server.beforeWrite = () => {};
      server.row = { data: laptop, revision: 2 };
    };
    await syncProgress(backend, "me");
    expect(canonical(server.row?.data)).toBe(canonical(mergeProgress(phone, laptop)));
  });

  it("does not overwrite data of a newer app version", async () => {
    const { server, backend } = fakeServer({ ...laptop, version: 2 } as unknown as ProgressState);
    await expect(syncProgress(backend, "me")).rejects.toThrow();
    expect(server.writes).toBe(0);
    expect(progressStore.get()).toEqual(phone);
  });

  it("stops when somebody else signed in while it was reading", async () => {
    const { server, backend } = fakeServer(laptop);
    const reading = syncProgress(backend, "me");
    switchOwner("other");
    await reading;
    expect(server.writes).toBe(0);
    expect(progressStore.get()).toEqual(state({}));
  });

  it("keeps accounts on a shared device apart", () => {
    switchOwner("other");
    expect(progressStore.get().cards).toEqual({});
    progressStore.set(() => laptop);
    switchOwner("me");
    expect(progressStore.get()).toEqual(phone);
    switchOwner("other");
    expect(progressStore.get()).toEqual(laptop);
  });
});
