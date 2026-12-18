import { describe, expect, it } from "vitest";

import { minutesByDay, recommend, weakTags } from "@/lib/learning/mistakes-core";

describe("weakTags", () => {
  it("keeps tags with enough answers and low accuracy, weakest first", () => {
    const r = weakTags([
      { tag: "grammar.articles", answered: 10, correct: 4 },
      { tag: "vocab.food", answered: 2, correct: 0 }, // too few answers
      { tag: "grammar.will", answered: 8, correct: 7 }, // strong
      { tag: "grammar.for_since", answered: 4, correct: 1 },
    ]);
    expect(r.map((x) => [x.tag, x.accuracy])).toEqual([
      ["grammar.for_since", 25],
      ["grammar.articles", 40],
    ]);
  });
  it("is empty without data", () => expect(weakTags([])).toEqual([]));
});

describe("recommend", () => {
  const cands = [
    { slug: "a", title: "A", tags: ["x", "x", "y"] },
    { slug: "b", title: "B", tags: ["x"] },
    { slug: "c", title: "C", tags: ["y"] },
  ];
  it("picks the exercise covering the weak tag most, skipping done ones and repeats", () => {
    const r = recommend([{ tag: "x", accuracy: 20 }, { tag: "y", accuracy: 40 }], cands, new Set());
    expect(r.map((x) => x.slug)).toEqual(["a", "c"]);
    expect(recommend([{ tag: "x", accuracy: 20 }], cands, new Set(["a"]))[0].slug).toBe("b");
  });
  it("returns nothing when every candidate is done", () => {
    expect(recommend([{ tag: "x", accuracy: 20 }], cands, new Set(["a", "b", "c"]))).toEqual([]);
  });
});

describe("minutesByDay", () => {
  it("sums per Vietnam-time day and fills empty days", () => {
    const today = new Date("2026-12-16T10:00:00Z");
    const r = minutesByDay(
      [
        { at: "2026-12-16T01:00:00Z", seconds: 600 },
        { at: "2026-12-16T02:00:00Z", seconds: 300 },
        { at: "2026-12-15T20:00:00Z", seconds: 120 }, // 03:00 on the 16th in Vietnam
      ],
      3,
      today,
    );
    expect(r).toEqual([
      { day: "2026-12-14", minutes: 0 },
      { day: "2026-12-15", minutes: 0 },
      { day: "2026-12-16", minutes: 17 },
    ]);
  });
});
