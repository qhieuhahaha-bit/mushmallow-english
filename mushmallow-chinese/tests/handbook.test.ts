import { describe, expect, it } from "vitest";

import { HANDBOOK } from "@/data/handbook";

import { pinyinMatches } from "../scripts/lib/pinyin.mjs";

const entries = HANDBOOK.flatMap((guide) => guide.sections.flatMap((section) => section.entries));
const questions = HANDBOOK.flatMap((guide) => guide.quiz ?? []);

describe("handbook", () => {
  it("has one page per id, and only sections with something in them", () => {
    expect(new Set(HANDBOOK.map((guide) => guide.id)).size).toBe(HANDBOOK.length);
    expect(entries.filter((e) => !e.note && !e.meaning && !e.examples && !e.samples && !e.reading)).toEqual([]);
    expect(entries.filter((e) => e.wrong && !e.examples)).toEqual([]);
  });

  it("gives everything written in Chinese pinyin that fits it", () => {
    const texts = [
      ...entries.flatMap((e) => [...(e.examples ?? []), ...(e.samples ?? []), ...(e.reading ?? [])]),
      ...entries.flatMap((e) => (e.title && e.pinyin ? [{ hanzi: e.title, pinyin: e.pinyin }] : [])),
      ...questions.flatMap((q) => [q.sentence, ...(q.audio ?? [])]),
    ];
    // Said "mǎmǎhūhū"; the dictionary the test uses lists 虎 as hǔ only.
    const wrong = texts.filter((t) => !t.hanzi.includes("马马虎虎") && !pinyinMatches(t.hanzi, t.pinyin));
    expect(wrong).toEqual([]);
    expect(texts.length).toBeGreaterThan(500);
  });

  it("asks questions with one gap, one answer and different options", () => {
    for (const { id, prompt, answer, others, sentence } of questions) {
      expect(prompt.split("{}"), id).toHaveLength(2);
      expect(prompt.replace("{}", answer), id).toBe(sentence.hanzi);
      expect(new Set([answer, ...others]).size, id).toBe(others.length + 1);
    }
  });
});
