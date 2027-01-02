import { describe, expect, it } from "vitest";

import { EXAMS } from "@/data/exams";
import { HANDBOOK } from "@/data/handbook";
import { QUESTIONS } from "@/data/questions";
import { sectionQuestions } from "@/lib/exam";
import { checkedAnswers, createRun } from "@/lib/exam-run";
import { mergeProgress } from "@/lib/merge";
import { buildSession } from "@/lib/practice";
import { openMistakes, parseProgress, withAnswers } from "@/lib/progress";
import { getUnits } from "@/data";

const empty = parseProgress(undefined);

describe("notebook of mistakes", () => {
  it("finds every question the app asks, each under its own id", () => {
    const quiz = HANDBOOK.flatMap((guide) => guide.quiz ?? []);
    const exam = EXAMS.flatMap((e) => e.sections.flatMap(sectionQuestions));
    const practice = getUnits(3).flatMap((unit) => buildSession(unit, { audio: true }));
    for (const { id } of [...quiz, ...exam, ...practice]) expect(QUESTIONS.get(id)?.id, id).toBe(id);
    for (const { id } of quiz) expect(QUESTIONS.get(id)?.kind, id).toBe("quiz");
    for (const { id } of exam) expect(QUESTIONS.get(id)?.kind, id).toBe("exam");
  });

  it("opens on a wrong answer and settles on a right one", () => {
    const wrong = withAnswers(empty, [{ id: "a", right: false }], "2027-01-01T00:00:00Z");
    const two = withAnswers(wrong, [{ id: "b", right: false }], "2027-01-02T00:00:00Z");
    expect(openMistakes(two)).toEqual(["b", "a"]);
    expect(openMistakes(withAnswers(two, [{ id: "b", right: true }], "2027-01-03T00:00:00Z"))).toEqual(["a"]);
    // A question that was never wrong leaves no trace.
    expect(withAnswers(empty, [{ id: "c", right: true }], "2027-01-03T00:00:00Z")).toBe(empty);
  });

  it("keeps the latest state of each question when devices are merged", () => {
    const phone = withAnswers(empty, [{ id: "a", right: false }], "2027-01-01T00:00:00Z");
    const laptop = withAnswers(phone, [{ id: "a", right: true }], "2027-01-02T00:00:00Z");
    expect(openMistakes(mergeProgress(phone, laptop))).toEqual([]);
    expect(mergeProgress(phone, laptop)).toEqual(mergeProgress(laptop, phone));
    expect(parseProgress({ mistakes: { a: { open: 1 }, b: null } }).mistakes).toEqual({});
  });

  it("learns from the questions of an exam that were answered and can be checked", () => {
    const exam = EXAMS[0]!;
    const [first, second] = exam.sections.flatMap(sectionQuestions).filter((q) => typeof q.answer === "number");
    const answers = { [first!.id]: first!.answer as number, [second!.id]: (second!.answer as number) + 1 };
    expect(checkedAnswers(exam, { ...createRun(exam, true, 0), answers })).toEqual([
      { id: first!.id, right: true },
      { id: second!.id, right: false },
    ]);
  });
});
