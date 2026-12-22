import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { HSK_LEVELS, parseLevel } from "@/data/hsk-levels";
import { STAGES } from "@/data/levels";

import { pinyinMatches } from "../scripts/lib/pinyin.mjs";

describe("curriculum data", () => {
  it("has one stage per HSK level, adding up to 2,000 words", () => {
    expect(STAGES.flatMap((s) => s.level ?? [])).toEqual(HSK_LEVELS);
    expect(STAGES.reduce((sum, s) => sum + (s.newWords ?? 0), 0)).toBe(2000);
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

  const units = HSK_LEVELS.flatMap(getUnits);
  const sentences = units.flatMap((u) => [
    ...u.words.map((w) => w.example),
    ...u.grammar.flatMap((g) => g.examples),
    ...u.ordering.map((o) => o.sentence),
  ]);

  it("has complete units, with enough words for four-option questions", () => {
    for (const unit of units) {
      expect(unit.id).toBe(`hsk${unit.level}-${String(unit.order).padStart(2, "0")}`);
      expect(unit.words.length, unit.id).toBeGreaterThanOrEqual(4);
      for (const word of unit.words) expect(word.id.startsWith(`hsk${unit.level}-`), word.id).toBe(true);
    }
  });

  it("gives every word and sentence pinyin that fits its characters", () => {
    const wrong = [...units.flatMap((u) => u.words), ...sentences].filter((s) => !pinyinMatches(s.hanzi, s.pinyin));
    expect(wrong).toEqual([]);
  });

  it("builds every ordering sentence from its tokens, in each accepted order", () => {
    for (const { id, tokens, alternatives = [], sentence } of units.flatMap((u) => u.ordering)) {
      expect(tokens.join(""), id).toBe(sentence.hanzi.replace(/[，。？！]/g, ""));
      for (const other of alternatives) expect([...other].sort(), id).toEqual([...tokens].sort());
    }
  });
});
