import { isAnswered, isCorrect, scoreQuestions, sectionQuestions, type Answers, type Marks } from "@/lib/exam";
import { recordAnswers, recordExam } from "@/lib/progress";
import { createPersistentStore, useStoredValue } from "@/lib/storage";
import type { ExamSection, MockExam } from "@/types/exam";

type SectionId = ExamSection["id"];

/** One sitting. Saved while it runs, so reloading the page neither loses answers nor stops the clock. */
export interface ExamRun {
  /** Listening is left out when the device has no Mandarin voice. */
  sectionIds: SectionId[];
  /** Index into `sectionIds`. */
  current: number;
  /** When the current section ends, in epoch milliseconds. */
  deadline: number;
  answers: Answers;
  /** Listening questions whose recording is over. They are played in order, and only once each. */
  heard: number;
  marks: Marks;
  finishedAt: string | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

export function parseRuns(saved: unknown): Record<string, ExamRun> {
  const isRun = (run: unknown) =>
    isRecord(run) &&
    Array.isArray(run.sectionIds) &&
    Number.isInteger(run.current) &&
    Number.isInteger(run.heard) &&
    Number.isFinite(run.deadline) &&
    isRecord(run.answers) &&
    isRecord(run.marks) &&
    (run.finishedAt === null || typeof run.finishedAt === "string");
  return Object.fromEntries(Object.entries(isRecord(saved) ? saved : {}).filter(([, run]) => isRun(run))) as Record<
    string,
    ExamRun
  >;
}

/** What the notebook of mistakes learns from a sitting: questions that were answered and can be checked by the app. */
export const checkedAnswers = (exam: MockExam, run: ExamRun) =>
  runSections(exam, run)
    .flatMap(sectionQuestions)
    .filter((question) => question.answer !== null && isAnswered(question, run.answers))
    .map((question) => ({ id: question.id, right: isCorrect(question, run.answers, run.marks) === true }));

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
    heard: 0,
    marks: {},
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

export const scoreRun = (exam: MockExam, run: ExamRun) =>
  scoreQuestions(runSections(exam, run).flatMap(sectionQuestions), run.answers, run.marks);

function save(exam: MockExam, run: ExamRun) {
  runStore.set((runs) => ({ ...runs, [exam.id]: run }));
  // A sitting nobody answered was abandoned, so it is not a result.
  if (run.finishedAt !== null && Object.keys(run.answers).length > 0) {
    recordExam({ examId: exam.id, finishedAt: run.finishedAt, ...scoreRun(exam, run) });
  }
}

function change(exam: MockExam, update: (run: ExamRun) => ExamRun) {
  const before = runStore.get()[exam.id];
  if (!before || before.finishedAt !== null) return;
  const after = update(applyClock(exam, before, Date.now()));
  if (after === before) return;
  save(exam, after);
  if (after.finishedAt !== null) recordAnswers(checkedAnswers(exam, after));
}

export function startExam(exam: MockExam, withListening: boolean) {
  save(exam, createRun(exam, withListening, Date.now()));
}

export function closeExam(exam: MockExam) {
  runStore.set((runs) => Object.fromEntries(Object.entries(runs).filter(([id]) => id !== exam.id)));
}

export const tickExam = (exam: MockExam) => change(exam, (run) => run);

/** `sectionId` guards against a click landing just after the clock moved on. */
const inSection = (sectionId: SectionId, update: (run: ExamRun) => ExamRun) => (run: ExamRun) =>
  run.finishedAt === null && run.sectionIds[run.current] === sectionId ? update(run) : run;

export function submitSection(exam: MockExam, sectionId: SectionId) {
  const submit = inSection(sectionId, (run) => nextSection(exam, run, Date.now()));
  change(exam, submit);
}

export function answerQuestion(exam: MockExam, sectionId: SectionId, questionId: string, answer: number | string) {
  const write = inSection(sectionId, (run) => ({ ...run, answers: { ...run.answers, [questionId]: answer } }));
  change(exam, write);
}

export function finishRecording(exam: MockExam, index: number) {
  const next = inSection("listening", (run) => (run.heard === index ? { ...run, heard: index + 1 } : run));
  change(exam, next);
}

export function markWriting(exam: MockExam, questionId: string, passed: boolean) {
  const run = runStore.get()[exam.id];
  if (run?.finishedAt) save(exam, { ...run, marks: { ...run.marks, [questionId]: passed } });
}
