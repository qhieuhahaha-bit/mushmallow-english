import { describe, expect, it } from "vitest";

import { getExam } from "@/data/exams";
import { formatClock, scoreQuestions, toPercent } from "@/lib/exam";
import { applyClock, createRun, nextSection, parseRuns, scoreRun } from "@/lib/exam-run";

const exam = getExam(1)!;
const MINUTE = 60_000;

describe("exam scoring", () => {
  it("counts right answers and treats skipped ones as wrong", () => {
    const [a, b, c] = exam.sections[0]!.questions;
    const answers = { [a!.id]: a!.answer, [b!.id]: (b!.answer + 1) % 3 };
    expect(scoreQuestions([a!, b!, c!], answers)).toEqual({ correct: 1, total: 3 });
    expect(toPercent({ correct: 1, total: 3 })).toBe(33);
    expect(toPercent({ correct: 0, total: 0 })).toBe(0);
  });

  it("formats the clock without ever going negative", () =>
    expect([65_000, 59_001, 400, 0, -5000].map(formatClock)).toEqual(["1:05", "1:00", "0:01", "0:00", "0:00"]));
});

describe("exam run", () => {
  it("gives each section its own time", () => {
    const run = createRun(exam, true, 0);
    expect(run).toMatchObject({ sectionIds: ["listening", "reading"], deadline: 5 * MINUTE });
    expect(nextSection(exam, run, 2 * MINUTE)).toMatchObject({ current: 1, deadline: 7 * MINUTE, finishedAt: null });
  });

  it("moves on by itself when time runs out, also after the page was closed", () => {
    const run = createRun(exam, true, 0);
    expect(applyClock(exam, run, 5 * MINUTE - 1)).toBe(run);
    expect(applyClock(exam, run, 6 * MINUTE)).toMatchObject({ current: 1, deadline: 10 * MINUTE });
    expect(applyClock(exam, run, 600 * MINUTE).finishedAt).toBe(new Date(10 * MINUTE).toISOString());
  });

  it("scores only the sections that were taken", () => {
    const run = createRun(exam, false, 0);
    expect(run.sectionIds).toEqual(["reading"]);
    expect(scoreRun(exam, run).total).toBe(exam.sections[1]!.questions.length);
  });

  it("drops damaged saved runs", () => {
    const run = createRun(exam, true, 0);
    expect(parseRuns({ ok: run, bad: { ...run, deadline: "x" }, none: null })).toEqual({ ok: run });
    expect(parseRuns("junk")).toEqual({});
  });
});
