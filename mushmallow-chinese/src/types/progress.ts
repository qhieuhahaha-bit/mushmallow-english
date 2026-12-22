import type { FoundationSectionId } from "./content";

/** Learner state, stored only in this browser. */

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
  lastReviewed: DayKey | null;
}

export interface ProgressState {
  /** Raised when the stored shape changes, so old data can be migrated. */
  version: 1;
  /** Where "Học tiếp" leads; null before the first lesson. */
  lastPath: string | null;
  /** Foundation sections the learner marked as finished. */
  foundation: FoundationSectionId[];
  units: Record<string, UnitProgress>;
  cards: Record<string, SrsCard>;
  /** Days with at least one learning action; the streak is derived from it. */
  activeDays: DayKey[];
  exams: ExamAttempt[];
}

export interface ExamAttempt {
  examId: string;
  finishedAt: string;
  correct: number;
  total: number;
}
