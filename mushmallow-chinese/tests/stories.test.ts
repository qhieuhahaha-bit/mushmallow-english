import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { getChapter, STORY_OUTLINE, STORY_PARTS } from "@/data/stories";
import { HSK_LEVELS } from "@/data/hsk-levels";
import { mergeProgress } from "@/lib/merge";
import { parseProgress } from "@/lib/progress";
import { syllables } from "@/lib/pinyin";
import type { StoryWord } from "@/types/story";

const chapters = STORY_OUTLINE.map(({ number }) => getChapter(number)!);
const wordsOf = (chapter: (typeof chapters)[number]) =>
  chapter.lines.flatMap((line) => line.tokens).filter((token): token is StoryWord => typeof token !== "string");

describe("story", () => {
  it("has one chapter for each lesson of the levels it covers", () => {
    for (const { level, chapters: part } of STORY_PARTS) {
      expect(part.map(({ lesson }) => lesson.order)).toEqual(getUnits(level).map((unit) => unit.order));
    }
    expect(STORY_OUTLINE.map(({ number }) => number)).toEqual(STORY_OUTLINE.map((_, i) => i + 1));
  });

  it("explains every word and gives it pinyin of the right length", () => {
    for (const chapter of chapters) {
      expect(chapter.lines.length).toBeGreaterThanOrEqual(8);
      for (const { hanzi, pinyin, meaning } of wordsOf(chapter)) {
        expect(meaning, hanzi).not.toBe("");
        if (hanzi === "嗯") continue; // ǹg is a syllable without a vowel
        const length = hanzi.replace(/(?<=.)儿$/, "").length;
        expect(syllables(pinyin.replace(/(?<=[^ '])r$/, "")).length, `${hanzi} ${pinyin}`).toBe(
          /^(女儿|儿子)$/.test(hanzi) ? 2 : length,
        );
      }
    }
  });

  it("uses at least two words of its lesson, and few from outside the levels read so far", () => {
    for (const chapter of chapters) {
      const { level, order } = chapter.lesson;
      const units = HSK_LEVELS.filter((l) => l <= level).flatMap(getUnits);
      const known = new Set(units.flatMap((unit) => [...unit.words, ...unit.extra].map((word) => word.hanzi)));
      const used = new Set(wordsOf(chapter).map((word) => word.hanzi));
      const unit = getUnits(level).find((u) => u.order === order)!;
      const taught = [...unit.words, ...unit.extra].filter((word) => used.has(word.hanzi));
      expect(taught.length, `chapter ${chapter.number}`).toBeGreaterThanOrEqual(2);
      const outside = wordsOf(chapter).filter((word) => word.isAhead && !known.has(word.hanzi));
      expect(new Set(outside.map((word) => word.hanzi)).size, `chapter ${chapter.number}`).toBeLessThanOrEqual(5);
    }
  });

  it("offers each right answer once among three", () => {
    for (const { questions } of chapters) {
      expect(questions).toHaveLength(2);
      for (const { answer, options } of questions) {
        expect(new Set(options).size).toBe(3);
        expect(options).toContain(answer);
      }
    }
  });

  it("keeps chapters read on either device", () => {
    const merged = mergeProgress(parseProgress({ stories: ["hsk1-2", 5] }), parseProgress({ stories: ["hsk1-1"] }));
    expect(merged.stories).toEqual(["hsk1-1", "hsk1-2"]);
  });
});
