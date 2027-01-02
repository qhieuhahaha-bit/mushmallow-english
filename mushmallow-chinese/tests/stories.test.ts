import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { getChapter, STORY_OUTLINE, STORY_PARTS } from "@/data/stories";
import { HSK_LEVELS } from "@/data/hsk-levels";
import { mergeProgress } from "@/lib/merge";
import { parseProgress } from "@/lib/progress";
import { syllables } from "@/lib/pinyin";
import { toChunks } from "@/lib/story-chunks";
import type { StoryWord } from "@/types/story";

const chapters = STORY_OUTLINE.map(({ number }) => getChapter(number)!);
const wordsOf = (chapter: (typeof chapters)[number]) =>
  chapter.lines.flatMap((line) => line.tokens).filter((token): token is StoryWord => typeof token !== "string");

describe("story", () => {
  it("has one chapter for each lesson of the levels it covers, in HSK 7–9 for about ten lessons", () => {
    for (const { level, chapters: part } of STORY_PARTS) {
      const orders = getUnits(level).map((unit) => unit.order);
      const last = orders.at(-1)!;
      expect(part.map(({ lesson }) => lesson.order)).toEqual(
        level === 7 ? orders.filter((order) => order === last || (order % 10 === 0 && order + 10 <= last)) : orders,
      );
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

  it("uses words of its lessons, and few from outside the levels read so far", () => {
    for (const chapter of chapters) {
      const { level, order } = chapter.lesson;
      const units = HSK_LEVELS.filter((l) => l <= level).flatMap(getUnits);
      const known = new Set(units.flatMap((unit) => [...unit.words, ...unit.extra].map((word) => word.hanzi)));
      const used = new Set(wordsOf(chapter).map((word) => word.hanzi));
      const before =
        chapters.findLast(({ lesson }) => lesson.level === level && lesson.order < order)?.lesson.order ?? 0;
      const own = getUnits(level).filter((u) => u.order > before && u.order <= order);
      const taught = own.flatMap((u) => [...u.words, ...u.extra]).filter((word) => used.has(word.hanzi));
      expect(taught.length, `chapter ${chapter.number}`).toBeGreaterThanOrEqual(level === 7 ? 4 : 2);
      const outside = wordsOf(chapter).filter((word) => word.isAhead && !known.has(word.hanzi));
      expect(new Set(outside.map((word) => word.hanzi)).size, `chapter ${chapter.number}`).toBeLessThanOrEqual(
        level === 7 ? 8 : 5,
      );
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

  it("keeps each mark on the row of its word", () => {
    const word = (hanzi: string) => ({ hanzi, pinyin: "", meaning: "", isAhead: false });
    const rows = (...tokens: (string | ReturnType<typeof word>)[]) =>
      toChunks(tokens).map((chunk) =>
        chunk.map(({ token }) => (typeof token === "string" ? token : token.hanzi)).join(""),
      );
    expect(rows(word("她"), word("说"), "：", "“", word("好"), "。", "”")).toEqual(["她", "说：", "“好。”"]);
    expect(rows(word("写"), "：“", word("猫"), word("来"), "？", "”")).toEqual(["写：“猫", "来？”"]);
    expect(rows("……", word("这"), word("是"), "，", "nấm", "！")).toEqual(["……", "这", "是，", "nấm！"]);
  });
});
