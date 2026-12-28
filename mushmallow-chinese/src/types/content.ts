/** Learning content. Everything here is authored in `src/data/`, never in components. */

/** 7 stands for HSK 7–9, which the syllabus treats as one level; show it with `levelName`. */
export type HskLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type StageId = "foundation" | "hsk1" | "hsk2" | "hsk3" | "hsk4" | "hsk5" | "hsk6" | "hsk7";

/** One stop on the path from zero to HSK 9. */
export interface Stage {
  id: StageId;
  title: string;
  /** Single character shown in the practice-grid mark. */
  mark: string;
  summary: string;
  href: string;
  /** null for the foundation stage. */
  level: HskLevel | null;
  /** New words this level adds in the target syllabus; null when the stage has no word list. */
  newWords: number | null;
}

export type PartOfSpeech =
  | "noun"
  | "verb"
  | "adjective"
  | "adverb"
  | "pronoun"
  | "numeral"
  | "measure"
  | "preposition"
  | "conjunction"
  | "particle"
  | "interjection"
  | "phrase";

/** A Chinese sentence with its reading and Vietnamese translation. */
export interface Sentence {
  /** Simplified characters. */
  hanzi: string;
  /** Pinyin with tone marks, e.g. "Nǐ hǎo". */
  pinyin: string;
  vi: string;
}

export interface Word {
  /** Stable and unique across all levels, because learner progress refers to it, e.g. "hsk1-ni-hao". */
  id: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
  /** Sino-Vietnamese reading, when it helps a Vietnamese learner remember the word. */
  hanViet?: string;
  pos: PartOfSpeech[];
  example: Sentence;
}

/** A word as it is mentioned next to another one. */
export type WordLink = Pick<Word, "id" | "hanzi" | "pinyin" | "meaning">;

/** What the rest of the vocabulary says about a word. */
export interface WordNote {
  antonyms: WordLink[];
  synonyms: WordLink[];
  /** Other words written with one of its characters, read the same way. */
  family: WordLink[];
  /** Measure words that go with it, e.g. "本". */
  measures: string[];
  /** Sentences from other places in the course that use it. */
  sentences: Sentence[];
}

export interface GrammarPoint {
  id: string;
  title: string;
  /** Pattern, e.g. "A + 是 + B". */
  structure: string;
  explanation: string;
  /** Common mistake made by Vietnamese speakers. */
  pitfall?: string;
  examples: Sentence[];
}

/** Put the tokens in order to build the sentence. */
export interface OrderingExercise {
  id: string;
  /** Tokens in the correct order, without punctuation; the UI shuffles them. */
  tokens: string[];
  /** Other correct orders, if the sentence allows them. */
  alternatives?: string[][];
  sentence: Sentence;
}

/** One lesson, stored as a JSON file in `src/data/hskN/`. */
export interface Unit {
  /** Stable, e.g. "hsk1-01". */
  id: string;
  level: HskLevel;
  /** Position within the level, starting at 1; also the URL segment. */
  order: number;
  title: string;
  titleZh: string;
  /** Single character shown in the practice-grid mark. */
  mark: string;
  description: string;
  words: Word[];
  /**
   * Words on the same topic from outside the HSK list of its level. Optional for the learner; ids start with "plus".
   * Some of those at levels 1 to 4 come back as HSK words at level 5 or 6.
   */
  extra: Word[];
  grammar: GrammarPoint[];
  /** Meaning and listening questions are generated from `words`, so only these are written by hand. */
  ordering: OrderingExercise[];
}

/** What lists and the dashboard need to know about a unit, without its content. */
export type UnitOutline = Pick<Unit, "id" | "level" | "order" | "title" | "titleZh" | "mark" | "description"> & {
  wordCount: number;
  extraCount: number;
};

/** 0 is the neutral tone. */
export type Tone = 0 | 1 | 2 | 3 | 4;

/** A short Chinese item used as an illustration. */
export interface Sample {
  hanzi: string;
  pinyin: string;
  meaning: string;
  note?: string;
}

export interface PinyinSound {
  /** As written in pinyin, e.g. "zh" or "üe". */
  symbol: string;
  /** How to pronounce it, explained through Vietnamese sounds. */
  tip: string;
  /** Speech engines cannot read a bare initial or final, so a real syllable is spoken instead. */
  sample: Sample;
}

export interface PinyinGroup {
  title: string;
  sounds: PinyinSound[];
}

export interface ToneInfo {
  tone: Tone;
  name: string;
  /** Pitch over time on the 1 (low) to 5 (high) scale, e.g. [2, 1, 4]. */
  contour: number[];
  tip: string;
  sample: Sample;
}

/** A pronunciation or spelling rule, such as the tone change of 一. */
export interface Rule {
  id: string;
  title: string;
  cases: { when: string; result: string; examples: Sample[] }[];
}

/** One of the eight basic strokes, shown highlighted inside a real character. */
export interface Stroke {
  id: string;
  name: string;
  nameZh: string;
  pinyin: string;
  description: string;
  character: string;
  /** Position of the stroke in the character's writing order, from 0. */
  strokeIndex: number;
}

export interface StrokeOrderRule {
  title: string;
  character: string;
  explanation: string;
}

export interface Radical {
  hanzi: string;
  /** Form used inside characters, e.g. 氵 for 水. */
  variant?: string;
  pinyin: string;
  /** Vietnamese name without "Bộ", e.g. "Thủy". */
  name: string;
  meaning: string;
  /** true when it is never used as a word by itself, so speech engines may not read it. */
  componentOnly?: boolean;
  examples: Sample[];
}

export interface RadicalGroup {
  title: string;
  radicals: Radical[];
}

export type FoundationSectionId = "thanh-dieu" | "pinyin" | "quy-tac" | "net-chu" | "bo-thu";

export interface FoundationSection {
  id: FoundationSectionId;
  title: string;
  mark: string;
  summary: string;
}
