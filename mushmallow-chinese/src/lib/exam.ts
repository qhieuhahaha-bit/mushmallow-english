import type { ExamQuestion, ExamSection } from "@/types/exam";

/** The real HSK also passes at 60% of the points. */
export const PASS_PERCENT = 60;

/** Chosen option index by question id. */
export type Answers = Readonly<Record<string, number>>;

export interface Score {
  correct: number;
  total: number;
}

export const isCorrect = (question: ExamQuestion, answers: Answers) => answers[question.id] === question.answer;

export function scoreQuestions(questions: readonly ExamQuestion[], answers: Answers): Score {
  return { correct: questions.filter((q) => isCorrect(q, answers)).length, total: questions.length };
}

export const toPercent = ({ correct, total }: Score) => (total === 0 ? 0 : Math.round((correct / total) * 100));

export const totalMinutes = (sections: readonly ExamSection[]) => sections.reduce((sum, s) => sum + s.minutes, 0);

export function formatClock(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** The sentence around the blank of a cloze question. */
export function splitCloze(question: ExamQuestion): [string, string] {
  const word = question.options[question.answer] ?? "";
  const at = question.sentence.hanzi.indexOf(word);
  return [question.sentence.hanzi.slice(0, at), question.sentence.hanzi.slice(at + word.length)];
}
