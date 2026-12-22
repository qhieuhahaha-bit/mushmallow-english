import type { HskLevel, Sentence } from "./content";

interface ExamQuestionBase {
  id: string;
  options: string[];
  /** Index into `options`. */
  answer: number;
  explanation: string;
}

/** `audio` is read aloud by the browser and shown only after submitting. */
export interface ListeningQuestion extends ExamQuestionBase {
  type: "listening";
  audio: Sentence;
  question: string;
}

export interface ReadingQuestion extends ExamQuestionBase {
  type: "reading";
  passage: Sentence;
  question: string;
}

/** `sentence` contains "___" where the answer goes. */
export interface ClozeQuestion extends ExamQuestionBase {
  type: "cloze";
  sentence: string;
}

export type ExamQuestion = ListeningQuestion | ReadingQuestion | ClozeQuestion;

export interface ExamSection {
  id: "listening" | "reading";
  title: string;
  questions: ExamQuestion[];
}

export interface MockExam {
  id: string;
  level: HskLevel;
  title: string;
  durationMinutes: number;
  sections: ExamSection[];
}
