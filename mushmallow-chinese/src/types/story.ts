import type { HskLevel } from "./content";

/** A chapter as the reader shows it: every word already carries its explanation. */

export interface StoryWord {
  hanzi: string;
  pinyin: string;
  meaning: string;
  /** Not taught by the lesson this chapter goes with, nor by an earlier one. */
  isAhead: boolean;
}

/** A string is a punctuation mark. */
export type StoryToken = StoryWord | string;

export interface StoryLine {
  /** Who speaks; left out when Linh tells the story. */
  speaker?: { mark: string; name: string };
  tokens: StoryToken[];
  vi: string;
}

export interface StoryQuestion {
  text: string;
  answer: string;
  options: string[];
}

export interface StoryChapter {
  id: string;
  /** Counted through all the parts. */
  number: number;
  lesson: { level: HskLevel; order: number };
  title: string;
  titleVi: string;
  /** Sets the scene, in Vietnamese. */
  scene: string;
  lines: StoryLine[];
  questions: StoryQuestion[];
}

export type StoryOutline = Pick<StoryChapter, "id" | "number" | "lesson" | "title" | "titleVi">;

export interface StoryPart {
  level: HskLevel;
  title: string;
  summary: string;
  chapters: StoryOutline[];
}
