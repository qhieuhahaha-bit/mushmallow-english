/** Learning content. Everything here is authored in `src/data/`, never in components. */

export type HskLevel = 1 | 2 | 3 | 4;

export type StageId = "foundation" | "hsk1" | "hsk2" | "hsk3" | "hsk4";

/** One stop on the path from zero to HSK 4. */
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

interface ExerciseBase {
  id: string;
  explanation?: string;
}

/** Choose the Vietnamese meaning of a word. Wrong options are drawn from the other words. */
export interface MeaningExercise extends ExerciseBase {
  type: "meaning";
  wordId: string;
}

/** Hear a word, choose its characters. */
export interface ListeningExercise extends ExerciseBase {
  type: "listening";
  wordId: string;
}

/** Put the tokens in order to build the sentence. */
export interface OrderingExercise extends ExerciseBase {
  type: "ordering";
  /** Tokens in the correct order; the UI shuffles them. */
  tokens: string[];
  /** Other correct orders, if the sentence allows them. */
  alternatives?: string[][];
  sentence: Sentence;
}

export type Exercise = MeaningExercise | ListeningExercise | OrderingExercise;

export interface Unit {
  /** Stable, e.g. "hsk1-01". */
  id: string;
  level: HskLevel;
  /** Position within the level, starting at 1; also the URL segment. */
  order: number;
  title: string;
  titleZh: string;
  description: string;
  words: Word[];
  grammar: GrammarPoint[];
  exercises: Exercise[];
}

/** 0 is the neutral tone. */
export type Tone = 0 | 1 | 2 | 3 | 4;

export interface PinyinSound {
  /** As written in pinyin, e.g. "zh" or "üe". */
  symbol: string;
  kind: "initial" | "final";
  group: string;
  /** How to pronounce it, explained through Vietnamese sounds. */
  tip: string;
  /** Speech engines cannot read a bare initial or final, so a real syllable is spoken instead. */
  sample: { hanzi: string; pinyin: string; meaning: string };
}

export interface ToneInfo {
  tone: Tone;
  name: string;
  /** Pitch on the 1–5 scale, e.g. "55" or "214". */
  contour: string;
  tip: string;
  sample: { hanzi: string; pinyin: string; meaning: string };
}

/** A pronunciation or writing rule, such as the tone change of 一. */
export interface Rule {
  id: string;
  title: string;
  explanation: string;
  examples: { hanzi: string; pinyin: string; meaning: string; note?: string }[];
}

export interface Stroke {
  /** The stroke itself, e.g. "㇏". */
  symbol: string;
  name: string;
  nameZh: string;
  direction: string;
  example: string;
}

export interface Radical {
  id: string;
  hanzi: string;
  /** Form used inside characters, e.g. 氵 for 水. */
  variant?: string;
  pinyin: string;
  /** Vietnamese name, e.g. "Bộ Thủy". */
  name: string;
  meaning: string;
  examples: { hanzi: string; pinyin: string; meaning: string }[];
}
