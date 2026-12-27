import type { Sample, Sentence } from "@/types/content";

/** One line of a dialogue when it has a speaker. */
export interface HandbookExample extends Sentence {
  speaker?: string;
}

/** One thing to look up: a pair of words, a rule, an idiom, a custom. */
export interface HandbookEntry {
  /** Chinese, Vietnamese or both. Left out for a plain list of phrases. */
  title?: string;
  /** Only for titles written in Chinese. */
  pinyin?: string;
  hanViet?: string;
  meaning?: string;
  note?: string;
  /** What learners say by mistake; the first example is the right way. */
  wrong?: string;
  examples?: HandbookExample[];
  samples?: Sample[];
  /** A text to read, sentence by sentence. */
  reading?: Sentence[];
}

export interface HandbookQuestion {
  id: string;
  /** `{}` marks the gap. */
  prompt: string;
  answer: string;
  others: string[];
  /** The prompt with the answer filled in. */
  sentence: Sentence;
  why: string;
  /** Shown before answering in place of the translation, when that would give the answer away. */
  hint?: string;
  /** A conversation to listen to first; its words stay hidden until the question is answered. */
  audio?: HandbookExample[];
}

export interface HandbookGuide {
  /** Also the URL segment. */
  id: string;
  title: string;
  mark: string;
  summary: string;
  intro?: string;
  sections: { title: string; entries: HandbookEntry[] }[];
  quiz?: HandbookQuestion[];
}

export type HandbookOutline = Pick<HandbookGuide, "id" | "title" | "mark" | "summary">;
