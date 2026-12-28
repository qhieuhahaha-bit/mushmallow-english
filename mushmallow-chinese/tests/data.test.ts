import { describe, expect, it } from "vitest";

import { getUnits } from "@/data";
import { EXAMS, getExam } from "@/data/exams";
import { HSK_LEVELS, parseLevel } from "@/data/hsk-levels";
import { STAGES } from "@/data/levels";
import relations from "@/data/relations.json";
import { getUnitNotes } from "@/data/word-notes";
import { WORDS } from "@/data/words";
import icons from "@/data/exams/icons.json";
import { countChars, partQuestions, questionNumber } from "@/lib/exam";
import type { ExamScene, ExamText } from "@/types/exam";

import { pinyinMatches } from "../scripts/lib/pinyin.mjs";

/** HSK 7–9 has one mock exam and no extra words yet. */
const LOWER_LEVELS = HSK_LEVELS.filter((level) => level <= 6);

describe("curriculum data", () => {
  it("has one stage per HSK level, adding up to 11,000 words", () => {
    expect(STAGES.flatMap((s) => s.level ?? [])).toEqual(HSK_LEVELS);
    expect(STAGES.reduce((sum, s) => sum + (s.newWords ?? 0), 0)).toBe(11000);
  });

  it("only accepts levels 1 to 7 in URLs", () => {
    expect(parseLevel("7")).toBe(7);
    for (const bad of ["0", "8", "7-9", "1.0", "", "abc"]) expect(parseLevel(bad)).toBeNull();
  });

  it("numbers units from 1 and never reuses a unit or word id", () => {
    const units = HSK_LEVELS.flatMap(getUnits);
    for (const level of HSK_LEVELS)
      expect(getUnits(level).map((u) => u.order)).toEqual(getUnits(level).map((_, i) => i + 1));
    const ids = [...units.map((u) => u.id), ...units.flatMap((u) => [...u.words, ...u.extra].map((w) => w.id))];
    expect(new Set(ids).size).toBe(ids.length);
  });

  const units = HSK_LEVELS.flatMap(getUnits);
  const sentences = units.flatMap((u) => [
    ...[...u.words, ...u.extra].map((w) => w.example),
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

  it("adds extra words to every unit of HSK 1–6, none of them from the list of its own level or an earlier one", () => {
    const taughtAt = new Map(units.toReversed().flatMap((u) => u.words.map((w) => [w.hanzi, u.level] as const)));
    const extra = units.flatMap((u) => u.extra);
    for (const unit of units) {
      if (unit.level <= 6) expect(unit.extra.length, unit.id).toBeGreaterThanOrEqual(8);
      for (const word of unit.extra) expect(word.id.startsWith(`plus${unit.level}-`), word.id).toBe(true);
    }
    const repeated = units.flatMap((u) => u.extra.filter((w) => (taughtAt.get(w.hanzi) ?? Infinity) <= u.level));
    expect(repeated.map((w) => w.hanzi)).toEqual([]);
    expect(new Set(extra.map((w) => w.hanzi)).size).toBe(extra.length);
    expect(extra.filter((w) => !w.example.hanzi.includes(w.hanzi.replace(/儿$/, ""))).map((w) => w.hanzi)).toEqual([]);
  });

  it("only relates words that exist, and never a word to itself", () => {
    const pairs = [...relations.antonyms, ...relations.synonyms];
    const ids = [...pairs.flat(), ...Object.keys(relations.measures)];
    expect(ids.filter((id) => !WORDS.has(id))).toEqual([]);
    expect(pairs.filter(([a, b]) => a === b)).toEqual([]);
  });

  it("finds related words that share a character and its reading", () => {
    const note = (hanzi: string) => {
      const unit = units.find((u) => u.words.some((w) => w.hanzi === hanzi))!;
      return getUnitNotes(unit)[unit.words.find((w) => w.hanzi === hanzi)!.id]!;
    };
    expect(note("大").antonyms.map((w) => w.hanzi)).toEqual(["小"]);
    expect(note("书").measures).toEqual(["本"]);
    expect(note("学校").family.map((w) => w.hanzi)).toContain("学生");
    // 银行 (háng) brings in 行业 (háng), but not 行李 (xíng).
    expect(
      note("银行")
        .family.map((w) => w.pinyin)
        .join(),
    ).not.toContain("xíng");
  });

  it("gives every word and sentence pinyin that fits its characters", () => {
    const wrong = [...units.flatMap((u) => [...u.words, ...u.extra]), ...sentences].filter(
      (s) => !pinyinMatches(s.hanzi, s.pinyin),
    );
    expect(wrong).toEqual([]);
  });

  it("builds every ordering sentence from its tokens, in each accepted order", () => {
    for (const { id, tokens, alternatives = [], sentence } of units.flatMap((u) => u.ordering)) {
      expect(tokens.join(""), id).toBe(sentence.hanzi.replace(/[，。？！]/g, ""));
      for (const other of alternatives) expect([...other].sort(), id).toEqual([...tokens].sort());
    }
  });

  it("has mock exams with the parts of the official paper: two for each of HSK 1–6, one for HSK 7–9", () => {
    const counts = (paper: number) =>
      LOWER_LEVELS.map((level) =>
        getExam(level, paper)?.sections.map((section) => section.parts.map((part) => partQuestions(part).length)),
      );
    const official = [
      [
        [5, 5, 5, 5],
        [5, 5, 5, 5],
      ],
      [
        [5, 10, 10],
        [5, 5, 10, 5],
        [5, 5],
      ],
      [
        [10, 10, 10],
        [10, 10, 10],
        [5, 5],
      ],
      [
        [14, 18],
        [10, 15, 7],
        [5, 1],
      ],
      [
        [19, 16],
        [10, 10, 15],
        [1, 1],
      ],
      [
        [8, 20, 12],
        [10, 10, 20],
        [1, 1],
      ],
    ];
    expect(counts(1)).toEqual(official);
    expect(counts(2)).toEqual(official);
    expect(getExam(7)?.sections.map((section) => section.parts.map((part) => partQuestions(part).length))).toEqual([
      [10, 12, 18],
      [28, 5, 14],
      [1, 1],
      [2, 2],
      [1, 3, 1],
    ]);
    expect(new Set(EXAMS.map((exam) => exam.id)).size).toBe(LOWER_LEVELS.length * 2 + 1);
    const minutes = [
      [12, 20],
      [17, 25, 10],
      [23, 30, 20],
      [20, 30, 25],
      [25, 35, 40],
      [30, 40, 45],
      [30, 60, 55, 41, 24],
    ];
    for (const exam of EXAMS) expect(exam.sections.map((section) => section.minutes)).toEqual(minutes[exam.level - 1]);
  });

  it("numbers exam questions in order and gives each a possible answer", () => {
    for (const exam of EXAMS) {
      const parts = exam.sections.flatMap((section) => section.parts);
      expect(parts.flatMap(partQuestions).map(questionNumber)).toEqual(
        parts.flatMap(partQuestions).map((_, i) => i + 1),
      );
      for (const group of parts.flatMap((part) => part.groups)) {
        // Shared options are used once each, the example included; from HSK 6 on there is one too many.
        if (group.bank) {
          const used = [
            ...group.questions.map((q) => q.answer),
            ...(group.example ? [group.example.answer] : []),
            ...(group.fixed ? [group.fixed.option] : []),
          ];
          expect(new Set(used).size, group.questions[0]?.id).toBe(used.length);
          expect(group.bank.length - used.length, group.questions[0]?.id).toBe(exam.level >= 6 ? 1 : 0);
        }
        for (const question of group.questions) {
          const options = question.options ?? group.bank;
          if (options) expect(options[question.answer as number], question.id).toBeDefined();
          if (options) expect(new Set(options.map((o) => JSON.stringify(o))).size, question.id).toBe(options.length);
          if (question.answer === null) expect(question.sample, question.id).toBeDefined();
          if (question.word) expect(question.sample?.hanzi, question.id).toContain(question.word.hanzi);
          for (const text of [question.sample?.hanzi ?? "", ...(question.accept ?? [])])
            if (question.maxChars) expect(countChars(text), question.id).toBeLessThanOrEqual(question.maxChars);
          if (question.minChars) expect(countChars(question.sample!.hanzi)).toBeGreaterThanOrEqual(question.minChars);
        }
      }
    }
  });

  it("prints pinyin at HSK 1–2 that fits the characters, and only draws pictures it has", () => {
    const texts: ExamText[] = [];
    const scenes: ExamScene[] = [];
    JSON.stringify(EXAMS, (_, value) => {
      if (value?.icons) scenes.push(value);
      if (value?.pinyin) texts.push(value);
      return value;
    });
    expect(texts.filter((t) => !pinyinMatches(t.hanzi.replaceAll("{}", ""), t.pinyin!.replaceAll("{}", "")))).toEqual(
      [],
    );
    expect(texts.length).toBeGreaterThan(200);
    expect(scenes.flatMap((scene) => scene.icons).filter((name) => !(name in icons))).toEqual([]);
  });
});
