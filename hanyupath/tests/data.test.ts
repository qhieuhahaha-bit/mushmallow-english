import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { HSK_LEVELS, parseLevel } from "@/data/hsk-levels";
import { STAGES } from "@/data/levels";

describe("curriculum data", () => {
  it("has one stage per HSK level, adding up to 1,200 words", () => {
    expect(STAGES.flatMap((s) => s.level ?? [])).toEqual(HSK_LEVELS);
    expect(STAGES.reduce((sum, s) => sum + (s.newWords ?? 0), 0)).toBe(1200);
  });

  it("only accepts levels 1 to 4 in URLs", () => {
    expect(parseLevel("4")).toBe(4);
    for (const bad of ["0", "5", "1.0", "", "abc"]) expect(parseLevel(bad)).toBeNull();
  });

  it("numbers units from 1 and never reuses a unit or word id", () => {
    const units = HSK_LEVELS.flatMap(getUnits);
    for (const level of HSK_LEVELS)
      expect(getUnits(level).map((u) => u.order)).toEqual(getUnits(level).map((_, i) => i + 1));
    const ids = [...units.map((u) => u.id), ...units.flatMap((u) => u.words.map((w) => w.id))];
    expect(new Set(ids).size).toBe(ids.length);
  });
});
