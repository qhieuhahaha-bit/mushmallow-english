import { addDays } from "@/lib/day";
import type { DayKey, SrsCard, SrsRating } from "@/types/progress";

const MIN_EASE = 1.3;
const MAX_INTERVAL_DAYS = 365;
/** A session short enough to finish; whatever is left can be reviewed right after it. */
export const SESSION_SIZE = 20;

const EASE_CHANGE: Record<SrsRating, number> = { again: -0.2, hard: -0.15, good: 0, easy: 0.15 };

function nextInterval({ intervalDays: days, repetitions, ease }: SrsCard, rating: SrsRating): number {
  if (rating === "again") return 0;
  if (repetitions === 0) return { hard: 1, good: 2, easy: 4 }[rating];
  const hard = Math.max(days + 1, Math.round(days * 1.2));
  if (rating === "hard") return hard;
  const good = Math.max(hard + 1, Math.round(days * ease));
  return rating === "good" ? good : Math.max(good + 1, Math.round(days * ease * 1.3));
}

/**
 * Shortened SM-2 with whole days. "again" keeps the card due today, so it comes back in the same
 * session, and it starts over once remembered. Each better rating always waits longer.
 */
export function reviewCard(card: SrsCard, rating: SrsRating, today: DayKey): SrsCard {
  const forgot = rating === "again";
  const intervalDays = Math.min(nextInterval(card, rating), MAX_INTERVAL_DAYS);
  return {
    ...card,
    ease: Math.max(MIN_EASE, Math.round((card.ease + EASE_CHANGE[rating]) * 100) / 100),
    intervalDays,
    repetitions: forgot ? 0 : card.repetitions + 1,
    lapses: card.lapses + (forgot && card.repetitions > 0 ? 1 : 0),
    due: addDays(today, intervalDays),
    lastReviewed: today,
  };
}

/** Cards due by today, longest overdue first. */
export function dueCards(cards: Record<string, SrsCard>, today: DayKey): SrsCard[] {
  return Object.values(cards)
    .filter((card) => card.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due));
}

export function describeInterval(days: number): string {
  if (days === 0) return "Hôm nay";
  if (days < 30) return `${days} ngày`;
  if (days < 360) return `${Math.round(days / 30)} tháng`;
  return "1 năm";
}
