import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { getChapter, STORY_OUTLINE } from "@/data/stories";
import { mergeProgress } from "@/lib/merge";
import { parseProgress } from "@/lib/progress";
import { syllables } from "@/lib/pinyin";
import type { StoryWord } from "@/types/story";

const chapters = STORY_OUTLINE.map(({ order }) => getChapter(order)!);
const wordsOf = (chapter: (typeof chapters)[number]) =>
  chapter.lines.flatMap((line) => line.tokens).filter((token): token is StoryWord => typeof token !== "string");

describe("story", () => {
  it("has one chapter for each HSK 1 lesson", () => {
    expect(STORY_OUTLINE.map((chapter) => chapter.order)).toEqual(getUnits(1).map((unit) => unit.order));
  });

  it("explains every word and gives it pinyin of the right length", () => {
    for (const chapter of chapters) {
      expect(chapter.lines.length).toBeGreaterThanOrEqual(8);
      for (const { hanzi, pinyin, meaning } of wordsOf(chapter)) {
        expect(meaning, hanzi).not.toBe("");
        const length = hanzi.replace(/(?<=.)儿$/, "").length;
        expect(syllables(pinyin.replace(/(?<=[^ '])r$/, "")).length, `${hanzi} ${pinyin}`).toBe(
          /^(女儿|儿子)$/.test(hanzi) ? 2 : length,
        );
      }
    }
  });

  it("uses at least two words of its lesson, and few from outside HSK 1", () => {
    const known = new Set(getUnits(1).flatMap((unit) => [...unit.words, ...unit.extra].map((word) => word.hanzi)));
    for (const chapter of chapters) {
      const used = new Set(wordsOf(chapter).map((word) => word.hanzi));
      const unit = getUnits(1).find((u) => u.order === chapter.order)!;
      const taught = [...unit.words, ...unit.extra].filter((word) => used.has(word.hanzi));
      expect(taught.length, `chapter ${chapter.order}`).toBeGreaterThanOrEqual(2);
      const outside = wordsOf(chapter).filter((word) => word.isAhead && !known.has(word.hanzi));
      expect(new Set(outside.map((word) => word.hanzi)).size, `chapter ${chapter.order}`).toBeLessThanOrEqual(5);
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
