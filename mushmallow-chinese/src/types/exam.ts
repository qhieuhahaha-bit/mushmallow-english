import type { HskLevel, Sentence } from "./content";

interface ExamQuestionBase {
  id: string;
  /** Read aloud for listening, shown for reading; for cloze it is the complete sentence. */
  sentence: Sentence;
  options: string[];
  /** Index into `options`. */
  answer: number;
  explanation: string;
}

export interface ListeningQuestion extends ExamQuestionBase {
  type: "listening";
  question: string;
}

export interface ReadingQuestion extends ExamQuestionBase {
  type: "reading";
  question: string;
}

/** The right option appears exactly once in `sentence.hanzi`; the UI blanks it out. */
export interface ClozeQuestion extends ExamQuestionBase {
  type: "cloze";
}

export type ExamQuestion = ListeningQuestion | ReadingQuestion | ClozeQuestion;

export interface ExamSection {
  id: "listening" | "reading";
  title: string;
  minutes: number;
  questions: ExamQuestion[];
}

export interface MockExam {
  /** Stable, e.g. "hsk1-de-1", because saved results refer to it. */
  id: string;
  level: HskLevel;
  sections: ExamSection[];
}
