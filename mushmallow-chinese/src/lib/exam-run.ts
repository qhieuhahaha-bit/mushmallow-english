import { scoreQuestions, type Answers } from "@/lib/exam";
import { recordExam } from "@/lib/progress";
import { createPersistentStore, useStoredValue } from "@/lib/storage";
import type { ExamSection, MockExam } from "@/types/exam";

/** One sitting. Saved while it runs, so reloading the page neither loses answers nor stops the clock. */
export interface ExamRun {
  /** Listening is left out when the device has no Mandarin voice. */
  sectionIds: ExamSection["id"][];
  /** Index into `sectionIds`. */
  current: number;
  /** When the current section ends, in epoch milliseconds. */
  deadline: number;
  answers: Answers;
  /** How often each listening question has been played. */
  plays: Record<string, number>;
  finishedAt: string | null;
}

export const MAX_PLAYS = 2;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

export function parseRuns(saved: unknown): Record<string, ExamRun> {
  const isRun = (run: unknown) =>
    isRecord(run) &&
    Array.isArray(run.sectionIds) &&
    Number.isInteger(run.current) &&
    Number.isFinite(run.deadline) &&
    isRecord(run.answers) &&
    isRecord(run.plays) &&
    (run.finishedAt === null || typeof run.finishedAt === "string");
  return Object.fromEntries(Object.entries(isRecord(saved) ? saved : {}).filter(([, run]) => isRun(run))) as Record<
    string,
    ExamRun
  >;
}

const runStore = createPersistentStore("mushmallow-chinese:exam-runs", parseRuns);

/** null until hydrated. */
export const useExamRuns = () => useStoredValue(runStore);

export const runSections = (exam: MockExam, run: ExamRun) =>
  run.sectionIds.flatMap((id) => exam.sections.find((section) => section.id === id) ?? []);

const endOf = (section: ExamSection | undefined, from: number) => from + (section?.minutes ?? 0) * 60_000;

export function createRun(exam: MockExam, withListening: boolean, now: number): ExamRun {
  const sections = exam.sections.filter((section) => withListening || section.id !== "listening");
  return {
    sectionIds: sections.map((section) => section.id),
    current: 0,
    deadline: endOf(sections[0], now),
    answers: {},
    plays: {},
    finishedAt: null,
  };
}

/** Close the current section at the given moment and open the next one, or finish the exam. */
export function nextSection(exam: MockExam, run: ExamRun, at: number): ExamRun {
  const following = runSections(exam, run)[run.current + 1];
  return following
    ? { ...run, current: run.current + 1, deadline: endOf(following, at) }
    : { ...run, finishedAt: new Date(at).toISOString() };
}

/** Apply the clock. A section that ran out while the page was closed is followed by the next one at that moment. */
export function applyClock(exam: MockExam, run: ExamRun, now: number): ExamRun {
  let result = run;
  while (result.finishedAt === null && now >= result.deadline) result = nextSection(exam, result, result.deadline);
  return result;
}

export function scoreRun(exam: MockExam, run: ExamRun) {
  return scoreQuestions(
    runSections(exam, run).flatMap((section) => section.questions),
    run.answers,
  );
}

function change(exam: MockExam, update: (run: ExamRun) => ExamRun) {
  const before = runStore.get()[exam.id];
  if (!before || before.finishedAt !== null) return;
  const after = update(applyClock(exam, before, Date.now()));
  if (after === before) return;
  runStore.set((runs) => ({ ...runs, [exam.id]: after }));
  // A sitting nobody answered was abandoned, so it is not a result.
  if (after.finishedAt !== null && Object.keys(after.answers).length > 0) {
    recordExam({ examId: exam.id, finishedAt: after.finishedAt, ...scoreRun(exam, after) });
  }
}

export function startExam(exam: MockExam, withListening: boolean) {
  runStore.set((runs) => ({ ...runs, [exam.id]: createRun(exam, withListening, Date.now()) }));
}

export function closeExam(exam: MockExam) {
  runStore.set((runs) => Object.fromEntries(Object.entries(runs).filter(([id]) => id !== exam.id)));
}

export const tickExam = (exam: MockExam) => change(exam, (run) => run);

/** `sectionId` guards against a click landing just after the clock moved on. */
const inSection = (sectionId: ExamSection["id"], update: (run: ExamRun) => ExamRun) => (run: ExamRun) =>
  run.finishedAt === null && run.sectionIds[run.current] === sectionId ? update(run) : run;

export const submitSection = (exam: MockExam, sectionId: ExamSection["id"]) =>
  change(
    exam,
    inSection(sectionId, (run) => nextSection(exam, run, Date.now())),
  );

export const answerQuestion = (exam: MockExam, sectionId: ExamSection["id"], questionId: string, option: number) =>
  change(
    exam,
    inSection(sectionId, (run) => ({ ...run, answers: { ...run.answers, [questionId]: option } })),
  );

export const countPlay = (exam: MockExam, sectionId: ExamSection["id"], questionId: string) =>
  change(
    exam,
    inSection(sectionId, (run) => ({
      ...run,
      plays: { ...run.plays, [questionId]: (run.plays[questionId] ?? 0) + 1 },
    })),
  );
