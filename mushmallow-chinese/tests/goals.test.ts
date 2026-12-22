import { beforeEach, describe, expect, it } from "vitest";

import { todayKey } from "@/lib/day";
import { BADGES, countPoints, goalsReached, longestStreak } from "@/lib/goals";
import { mergeProgress } from "@/lib/merge";
import { finishWords, parseProgress, progressStore, recordGame, recordReview, recordWriting } from "@/lib/progress";

beforeEach(() => progressStore.set(() => parseProgress(undefined)));

describe("daily goals", () => {
  it("counts new words once, and only reviews that were remembered", () => {
    const today = todayKey();
    finishWords("u", ["a", "b"]);
    finishWords("u", ["a", "b"]);
    recordReview("a", "again");
    recordReview("a", "good");
    expect(progressStore.get().daily[today]).toEqual({ words: 3, characters: 0, games: 0 });
  });

  it("adds the bonus once all three are done", () => {
    finishWords(
      "u",
      Array.from({ length: 10 }, (_, i) => `w${i}`),
    );
    for (let i = 0; i < 3; i++) recordWriting();
    expect(goalsReached(progressStore.get(), todayKey())).toBe(2);
    expect(countPoints(progressStore.get())).toBe(10 + 6 + 10);
    recordGame("lat-the", 80);
    recordGame("lat-the", 50);
    expect(goalsReached(progressStore.get(), todayKey())).toBe(3);
    expect(countPoints(progressStore.get())).toBe(10 + 6 + 10 + 20 + 30);
    expect(progressStore.get().bestGames).toEqual({ "lat-the": 80 });
  });

  it("survives damaged data and merges two devices without counting twice", () => {
    const a = parseProgress({
      daily: { d: { words: 5, characters: 1, games: 0 }, x: 3 },
      bestGames: { "lat-the": 70, y: "z" },
    });
    const b = parseProgress({ daily: { d: { words: 2, characters: 4, games: 1 } }, bestGames: { "lat-the": 90 } });
    expect(a.bestGames).toEqual({ "lat-the": 70 });
    const merged = mergeProgress(a, b);
    expect(merged.daily).toEqual({ d: { words: 5, characters: 4, games: 1 } });
    expect(merged.bestGames).toEqual({ "lat-the": 90 });
    expect(mergeProgress(merged, a)).toEqual(merged);
  });
});

describe("badges", () => {
  it("remembers the longest streak after it ends", () => {
    expect(longestStreak(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-09"])).toBe(3);
    expect(longestStreak([])).toBe(0);
  });
  it("starts with none earned", () => {
    const empty = parseProgress(undefined);
    expect(BADGES.filter((badge) => badge.value(empty) >= badge.target)).toEqual([]);
  });
});
