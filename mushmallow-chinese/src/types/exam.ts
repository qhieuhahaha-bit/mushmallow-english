import type { HskLevel } from "./content";

/** `{}` or `{0}`, `{1}`… in a text marks a blank to fill in. Pinyin is printed at HSK 1–2 only. */
export interface ExamText {
  hanzi: string;
  pinyin?: string;
  vi: string;
}

export interface ExamLine extends ExamText {
  /** 问 is the question asked about the text before it. */
  who?: "男" | "女" | "A" | "B" | "问";
}

export interface ExamScene {
  /** Names in `src/data/exams/icons.json`. */
  icons: string[];
  alt: string;
}

export type ExamOption = ExamText | ExamScene;

/** A character with some of its strokes left out. */
export interface ExamGlyph {
  char: string;
  /** Stroke indexes, from 0. */
  missing: number[];
}

/**
 * pick: choose among the question's own options; bank: match with options shared by the group;
 * insert: the same, for blanks inside one passage; cloze: blanks inside one passage, each with its own options;
 * order: put the paragraphs of the bank in order, one question per place; component: find the missing part of a character;
 * character: write one character; sentence, essay: free writing, marked by the learner;
 * judge: does a statement match the recording; short: answer in a few words;
 * translate: from Vietnamese, in writing; speak: said aloud, marked by the learner.
 */
export type ExamPartKind =
  | "pick"
  | "bank"
  | "insert"
  | "cloze"
  | "order"
  | "component"
  | "character"
  | "sentence"
  | "essay"
  | "judge"
  | "short"
  | "translate"
  | "speak";

export interface ExamChart {
  title: ExamText;
  /** Printed after every value. */
  unit: string;
  /** What the values of a row stand for, in order. */
  series: string[];
  rows: { label: ExamText; values: number[] }[];
}

export interface ExamQuestion {
  id: string;
  /** Read aloud in the listening section, printed elsewhere. */
  lines: ExamLine[];
  options?: ExamOption[];
  /** Option index, the character to write, or null when the learner marks the answer. */
  answer: number | string | null;
  explanation: string;
  glyph?: ExamGlyph;
  /** Pinyin of the character to write. */
  hint?: string;
  scene?: ExamScene;
  /** Pictures that tell a story, in order. */
  scenes?: ExamScene[];
  /** The word a sentence has to contain. */
  word?: ExamText;
  minChars?: number;
  /** An answer in a few words. One equal to the sample or to `accept` is right; the learner marks any other. */
  maxChars?: number;
  accept?: string[];
  /** Printed even when the lines are only heard. */
  prompt?: ExamText;
  /** Vietnamese text to translate. */
  source?: string;
  chart?: ExamChart;
  /** Time to speak. */
  seconds?: number;
  sample?: ExamText;
}

/** Questions shown together. */
export interface ExamGroup {
  lines?: ExamLine[];
  bank?: ExamOption[];
  /** The lines are played, not printed. Always so in the listening section. */
  heard?: boolean;
  /** A paragraph whose place, counted from 1, is given. Its option is used up. */
  fixed?: { place: number; option: number };
  /** Solved for the learner, as on the real paper; its option is used up. */
  example?: { lines: ExamLine[]; answer: number; glyph?: ExamGlyph };
  questions: ExamQuestion[];
}

export interface ExamPart {
  kind: ExamPartKind;
  groups: ExamGroup[];
}

export interface ExamSection {
  id: "listening" | "reading" | "writing" | "translation" | "speaking";
  minutes: number;
  parts: ExamPart[];
}

export interface ExamAudio {
  /** How often each recording is played. */
  plays: number;
  /** Time to answer before the next recording. */
  gapSeconds: number;
  rate: number;
}

export interface MockExam {
  /** Stable, e.g. "hsk1-chuan-1", because saved results refer to it. */
  id: string;
  level: HskLevel;
  audio: ExamAudio;
  sections: ExamSection[];
}
