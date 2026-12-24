import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import compounds from "@/data/compounds.json";
import { HSK_LEVELS } from "@/data/hsk-levels";
import {
  compoundQuestions,
  isCompound,
  memoryScore,
  memoryTiles,
  PAIR_COUNT,
  QUESTION_COUNT,
  speedQuestions,
  toneQuestions,
  toneVariants,
} from "@/lib/games";

const levels = HSK_LEVELS.map((level) => getUnits(level).flatMap((unit) => unit.words));

describe("word games", () => {
  it("deals six different pairs", () => {
    for (const words of levels) {
      const tiles = memoryTiles(words);
      expect(tiles).toHaveLength(PAIR_COUNT * 2);
      expect(new Set(tiles.map((t) => (t.side === "hanzi" ? t.word.hanzi : t.word.meaning))).size).toBe(tiles.length);
    }
    expect([memoryScore(6), memoryScore(10), memoryScore(99)]).toEqual([100, 80, 10]);
  });

  it("always has one right answer among four in the listening game", () => {
    for (const words of levels) {
      for (const { word, options } of speedQuestions(words)) {
        expect(new Set(options.map((o) => o.pinyin.toLowerCase())).size).toBe(4);
        expect(options).toContain(word);
      }
    }
  });

  it("only changes the tones, and keeps the right reading once", () => {
    expect(toneVariants("mǎ")).toEqual(["mā", "má", "mǎ", "mà"]);
    expect(toneVariants("péngyou")).toEqual(["pēngyou", "péngyou", "pěngyou", "pèngyou"]);
    expect(toneVariants("lǜsè")).toContain("lǘsě");
    for (const words of levels) {
      const questions = toneQuestions(words);
      expect(questions).toHaveLength(QUESTION_COUNT);
      for (const { word, options } of questions) {
        expect(new Set(options).size).toBe(4);
        expect(options.filter((option) => option === word.pinyin.normalize("NFC"))).toHaveLength(1);
      }
    }
  });
});

describe("character building", () => {
  it("has two different parts for every character", () => {
    expect(new Set(compounds.map((c) => c.hanzi)).size).toBe(compounds.length);
    const pairs = compounds.map((c) => [...c.parts].sort().join(""));
    expect(new Set(pairs).size).toBe(pairs.length);
    for (const { hanzi, parts, story } of compounds) {
      expect(new Set(parts).size, hanzi).toBe(2);
      expect(
        parts.some((part) => story.includes(part)),
        hanzi,
      ).toBe(true);
    }
  });

  it("offers both parts among six tiles", () => {
    for (const { compound, tiles } of compoundQuestions(compounds)) {
      expect(new Set(tiles).size).toBe(6);
      if (compound.parts.includes("讠")) expect(tiles).not.toContain("言");
      if (compound.parts.includes("口")) expect(tiles).not.toContain("囗");
      expect(isCompound(compound, tiles.filter((tile) => compound.parts.includes(tile)).reverse())).toBe(true);
      expect(isCompound(compound, tiles.filter((tile) => !compound.parts.includes(tile)).slice(0, 2))).toBe(false);
    }
  });
});
