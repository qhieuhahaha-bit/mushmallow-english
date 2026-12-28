import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { HSK_LEVELS } from "@/data/hsk-levels";
import { buildSession, isOrderCorrect, type Question } from "@/lib/practice";

/** Repeatable pseudo-random numbers. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

describe("buildSession", () => {
  // One `expect` per level: a separate one for each of the 100,000 or so questions takes seconds by itself.
  it.each(HSK_LEVELS)("always offers four distinct options with exactly one right answer at level %i", (level) => {
    const isFair = (q: Question) => {
      if (q.type === "ordering") {
        const sameTokens = [...q.tokens].sort().join("|") === [...q.exercise.tokens].sort().join("|");
        return sameTokens && !isOrderCorrect(q.exercise, q.tokens);
      }
      return (
        q.options.length === 4 &&
        new Set(q.options.map((o) => o.meaning)).size === 4 &&
        new Set(q.options.map((o) => o.hanzi)).size === 4 &&
        q.options.filter((o) => o.id === q.word.id).length === 1 &&
        !(q.type === "listening" && /^[得还长只地]$/.test(q.word.hanzi))
      );
    };
    const unfair = getUnits(level).flatMap((unit) =>
      Array.from({ length: 20 }, (_, i) => buildSession(unit, { audio: true, random: seeded(i + 1) }))
        .flat()
        .filter((q) => !isFair(q))
        .map((q) => q.id),
    );
    expect(unfair).toEqual([]);
  });

  it("skips listening when there is no voice", () => {
    const [unit] = getUnits(1);
    expect(buildSession(unit!, { audio: false }).some((q) => q.type === "listening")).toBe(false);
  });
});

describe("isOrderCorrect", () => {
  const exercise = {
    id: "x",
    tokens: ["明年", "我", "去"],
    alternatives: [["我", "明年", "去"]],
    sentence: { hanzi: "", pinyin: "", vi: "" },
  };
  it("accepts listed alternatives only", () => {
    expect(isOrderCorrect(exercise, ["我", "明年", "去"])).toBe(true);
    expect(isOrderCorrect(exercise, ["去", "我", "明年"])).toBe(false);
  });
});
