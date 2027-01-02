import type { FoundationSectionId } from "./content";

/** Learner state, kept in this browser and, for signed-in learners, copied to their account. */

/** Local calendar day, "YYYY-MM-DD". */
export type DayKey = string;

export interface Settings {
  showPinyin: boolean;
  speechRate: SpeechRate;
}

export type SpeechRate = 0.75 | 1;

export type LessonTab = "words" | "writing" | "grammar" | "practice";

export interface UnitProgress {
  lastTab: LessonTab;
  completedTabs: LessonTab[];
  /** Best practice result, 0–100; null until practice is finished once. */
  bestScore: number | null;
  /** ISO time `lastTab` was opened. */
  openedAt?: string;
}

export type SrsRating = "again" | "hard" | "good" | "easy";

export interface SrsCard {
  wordId: string;
  /** SM-2 ease factor, never below 1.3. */
  ease: number;
  intervalDays: number;
  /** Successful reviews in a row. */
  repetitions: number;
  lapses: number;
  due: DayKey;
  /** ISO time; data saved by the first versions holds only the day. */
  lastReviewed: string | null;
}

export type GameId = "lat-the" | "nghe-nhanh" | "thanh-dieu" | "ghep-chu";

/** What was done on one day. The daily goals, points and badges are all worked out from these numbers. */
export interface DailyCounts {
  /** Words added to the review list or remembered in a review. */
  words: number;
  /** Characters written from memory. */
  characters: number;
  /** Games played to the end. */
  games: number;
}

/** A question answered wrong, until it is answered right. */
export interface Mistake {
  /** Settled ones are kept, so that another device does not bring them back. */
  open: boolean;
  /** ISO time of the last change. */
  at: string;
}

export interface ProgressState {
  /** Raised when the stored shape changes, so old data can be migrated. */
  version: 1;
  /** Where "Học tiếp" leads; null before the first lesson. */
  lastPath: string | null;
  /** The times below (ISO) tell which device changed something last when two states are merged. */
  lastPathAt?: string;
  /** Foundation sections the learner marked as finished. */
  foundation: FoundationSectionId[];
  foundationChangedAt?: Partial<Record<FoundationSectionId, string>>;
  units: Record<string, UnitProgress>;
  cards: Record<string, SrsCard>;
  /** Days with at least one learning action; the streak is derived from it. */
  activeDays: DayKey[];
  exams: ExamAttempt[];
  daily: Record<DayKey, DailyCounts>;
  bestGames: Partial<Record<GameId, number>>;
  /** Ids of the story chapters read to the end. */
  stories: string[];
  /** By question id; `src/data/questions.ts` finds the question. */
  mistakes: Record<string, Mistake>;
}

export interface ExamAttempt {
  examId: string;
  finishedAt: string;
  correct: number;
  total: number;
  /** ISO time of the last change; marking free writing changes the score. */
  savedAt?: string;
}
