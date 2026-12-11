/**
 * Flashcard scheduling with FSRS (ts-fsrs). Pure functions: the server actions
 * load a card row, call schedule(), and write the result back.
 */
import { createEmptyCard, fsrs, Rating, type Card, type Grade, type State } from "ts-fsrs";

export type SrsRating = 1 | 2 | 3 | 4; // again, hard, good, easy

export const RATING_LABEL: Record<SrsRating, string> = {
  1: "Quên",
  2: "Khó",
  3: "Nhớ",
  4: "Dễ",
};

/** The columns of public.srs_cards that FSRS reads and writes. */
export interface SrsCardRow {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  learning_steps: number;
  state: number;
  last_review: string | null;
}

const scheduler = fsrs({ enable_fuzz: false });

function toCard(row: SrsCardRow | null, now: Date): Card {
  if (!row) return createEmptyCard(now);
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsed_days,
    scheduled_days: row.scheduled_days,
    reps: row.reps,
    lapses: row.lapses,
    learning_steps: row.learning_steps,
    state: row.state as State,
    last_review: row.last_review ? new Date(row.last_review) : undefined,
  };
}

/** Next state of a card (a new one when `row` is null) after a rating. */
export function schedule(
  row: SrsCardRow | null,
  rating: SrsRating,
  now = new Date(),
): SrsCardRow & { stateBefore: number } {
  const card = toCard(row, now);
  const { card: next } = scheduler.next(card, now, rating as Grade);
  return {
    stateBefore: card.state,
    due: next.due.toISOString(),
    stability: next.stability,
    difficulty: next.difficulty,
    elapsed_days: next.elapsed_days,
    scheduled_days: next.scheduled_days,
    reps: next.reps,
    lapses: next.lapses,
    learning_steps: next.learning_steps,
    state: next.state,
    last_review: now.toISOString(),
  };
}

/** "10 phút nữa", "3 ngày nữa"… for the time until the next review. */
export function formatInterval(dueIso: string, now = new Date()): string {
  const minutes = Math.max(1, Math.round((new Date(dueIso).getTime() - now.getTime()) / 60000));
  if (minutes < 60) return `${minutes} phút nữa`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ nữa`;
  const days = Math.round(hours / 24);
  if (days < 31) return `${days} ngày nữa`;
  const months = Math.round(days / 30);
  return `${months} tháng nữa`;
}

export { Rating };
