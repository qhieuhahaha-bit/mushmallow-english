import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { EXAMS, getExam } from "@/data/exams";
import { HSK_LEVELS, parseLevel } from "@/data/hsk-levels";
import { STAGES } from "@/data/levels";
import { splitCloze } from "@/lib/exam";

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

  it("has a valid mock exam for every level", () => {
    for (const level of HSK_LEVELS) expect(getExam(level)?.id).toBe(`hsk${level}-de-1`);
    const questions = EXAMS.flatMap((exam) => exam.sections.flatMap((section) => section.questions));
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    for (const question of questions) {
      const { id, sentence, options, answer } = question;
      expect(pinyinMatches(sentence.hanzi, sentence.pinyin), id).toBe(true);
      expect(new Set(options).size, id).toBe(options.length);
      expect(options[answer], id).toBeTruthy();
      if (question.type === "cloze") expect(splitCloze(question).join(options[answer]), id).toBe(sentence.hanzi);
      if (question.type === "cloze") expect(sentence.hanzi.split(options[answer]!).length, id).toBe(2);
    }
  });
});
