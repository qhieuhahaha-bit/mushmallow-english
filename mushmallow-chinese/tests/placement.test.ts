import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { HSK_LEVELS } from "@/data/hsk-levels";
import { buildRound, place, ROUND_SIZE, type RoundResult } from "@/lib/placement";

/** Someone who knows every level below `start` and nothing from there on. */
function run(start: number) {
  const results: RoundResult[] = [];
  for (;;) {
    const step = place(results);
    if ("start" in step) return { start: step.start, rounds: results.length };
    results.push({ level: step.next, right: step.next < start ? ROUND_SIZE : 0 });
  }
}

describe("placement test", () => {
  it("finds the first level not known, in four rounds at most", () => {
    for (const level of HSK_LEVELS) expect(run(level).start).toBe(level);
    expect(run(8).start).toBeNull();
    for (const level of [...HSK_LEVELS, 8]) expect(run(level).rounds).toBeLessThanOrEqual(4);
  });

  it("asks a full round at every level, with four options for each word", () => {
    for (const level of HSK_LEVELS) {
      const round = buildRound(getUnits(level), Math.random);
      expect(new Set(round.map((q) => q.id)).size).toBe(ROUND_SIZE);
      for (const question of round) if (question.type !== "ordering") expect(question.options).toHaveLength(4);
    }
  });
});
