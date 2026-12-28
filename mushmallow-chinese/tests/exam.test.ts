import { describe, expect, it } from "vitest";

import { getExam } from "@/data/exams";
import {
  countChars,
  fillBlanks,
  formatClock,
  isCorrect,
  scoreQuestions,
  sectionQuestions,
  toPercent,
} from "@/lib/exam";
import { applyClock, createRun, nextSection, parseRuns, scoreRun } from "@/lib/exam-run";

const exam = getExam(1)!;
const MINUTE = 60_000;

describe("exam scoring", () => {
  it("counts right answers and treats skipped ones as wrong", () => {
    const [a, b, c] = sectionQuestions(exam.sections[0]!);
    const answers = { [a!.id]: a!.answer as number, [b!.id]: ((b!.answer as number) + 1) % 3 };
    expect(scoreQuestions([a!, b!, c!], answers, {})).toEqual({ correct: 1, total: 3 });
    expect(toPercent({ correct: 1, total: 3 })).toBe(33);
    expect(toPercent({ correct: 0, total: 0 })).toBe(0);
  });

  it("grades written characters and leaves free writing to the learner", () => {
    const [character, , , , , sentence] = sectionQuestions(getExam(3)!.sections[2]!);
    expect(isCorrect(character!, { [character!.id]: " 多 " }, {})).toBe(true);
    expect(isCorrect(character!, { [character!.id]: "少" }, {})).toBe(false);
    const answers = { [sentence!.id]: "我去游泳。" };
    expect(isCorrect(sentence!, answers, {})).toBeNull();
    expect(isCorrect(sentence!, { [sentence!.id]: "  " }, {})).toBe(false);
    expect(scoreQuestions([sentence!], answers, {})).toEqual({ correct: 0, total: 0 });
    expect(scoreQuestions([sentence!], answers, { [sentence!.id]: true })).toEqual({ correct: 1, total: 1 });
  });

  it("recognises short answers and leaves other wordings to the learner", () => {
    const question = sectionQuestions(getExam(7)!.sections[0]!).find((q) => q.accept)!;
    const answer = (text: string, marks = {}) => isCorrect(question, { [question.id]: text }, marks);
    expect(answer(` ${question.sample!.hanzi}。`)).toBe(true);
    expect(answer(question.accept![0]!)).toBe(true);
    expect(answer("别的")).toBeNull();
    expect(answer("别的", { [question.id]: true })).toBe(true);
    expect(answer("。")).toBeNull();
    expect(answer("")).toBe(false);
  });

  it("fills blanks and counts characters", () => {
    expect(fillBlanks("我{}茶", ["喝"])).toBe("我喝茶");
    expect(fillBlanks("{0}，{1}。", ["一", "二"])).toBe("一，二。");
    expect(countChars("你好， 世界。\n")).toBe(6);
  });

  it("formats the clock without ever going negative", () =>
    expect([65_000, 59_001, 400, 0, -5000].map(formatClock)).toEqual(["1:05", "1:00", "0:01", "0:00", "0:00"]));
});

describe("exam run", () => {
  it("gives each section its own time", () => {
    const run = createRun(exam, true, 0);
    expect(run).toMatchObject({ sectionIds: ["listening", "reading"], deadline: 12 * MINUTE });
    expect(nextSection(exam, run, 2 * MINUTE)).toMatchObject({ current: 1, deadline: 22 * MINUTE, finishedAt: null });
  });

  it("moves on by itself when time runs out, also after the page was closed", () => {
    const run = createRun(exam, true, 0);
    expect(applyClock(exam, run, 12 * MINUTE - 1)).toBe(run);
    expect(applyClock(exam, run, 13 * MINUTE)).toMatchObject({ current: 1, deadline: 32 * MINUTE });
    expect(applyClock(exam, run, 600 * MINUTE).finishedAt).toBe(new Date(32 * MINUTE).toISOString());
  });

  it("scores only the sections that were taken", () => {
    const run = createRun(exam, false, 0);
    expect(run.sectionIds).toEqual(["reading"]);
    expect(scoreRun(exam, run).total).toBe(20);
  });

  it("drops damaged saved runs", () => {
    const run = createRun(exam, true, 0);
    expect(parseRuns({ ok: run, bad: { ...run, deadline: "x" }, none: null })).toEqual({ ok: run });
    expect(parseRuns("junk")).toEqual({});
  });
});
