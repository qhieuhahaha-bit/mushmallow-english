import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { HSK_LEVELS } from "@/data/hsk-levels";
import { buildSession, isOrderCorrect } from "@/lib/practice";

/** Repeatable pseudo-random numbers. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

describe("buildSession", () => {
  it("always offers four distinct options with exactly one right answer", () => {
    for (const unit of HSK_LEVELS.flatMap(getUnits)) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const q of buildSession(unit, { audio: true, random: seeded(seed) })) {
          if (q.type === "ordering") {
            expect([...q.tokens].sort()).toEqual([...q.exercise.tokens].sort());
            expect(isOrderCorrect(q.exercise, q.tokens)).toBe(false);
          } else {
            expect(new Set(q.options.map((o) => o.meaning)).size).toBe(4);
            expect(new Set(q.options.map((o) => o.hanzi)).size).toBe(4);
            if (q.type === "listening") expect(q.word.hanzi).not.toMatch(/^[得还长只地]$/);
            expect(q.options.filter((o) => o.id === q.word.id)).toHaveLength(1);
          }
        }
      }
    }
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
