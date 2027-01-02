import { makeChoice, makeOrdering, shuffle, type Question } from "@/lib/practice";
import type { HskLevel, Unit } from "@/types/content";

const WORD_COUNT = 6;
const ORDER_COUNT = 2;

export const ROUND_SIZE = WORD_COUNT + ORDER_COUNT;
/** Right answers needed to count a level as known. */
export const ROUND_PASS = 6;

const FIRST_LEVEL: HskLevel = 3;
const LAST_LEVEL: HskLevel = 7;

export interface RoundResult {
  level: HskLevel;
  right: number;
}

/**
 * Halves the range of levels after every round. `start` is the first level not known yet, or null when even
 * the last one is; otherwise `next` is the level to ask about.
 */
export function place(results: readonly RoundResult[]): { next: HskLevel } | { start: HskLevel | null } {
  let low = 1;
  let high = LAST_LEVEL + 1;
  for (const { level, right } of results) {
    if (right >= ROUND_PASS) low = Math.max(low, level + 1);
    else high = Math.min(high, level);
  }
  if (low >= high) return { start: low > LAST_LEVEL ? null : (low as HskLevel) };
  return { next: results.length === 0 ? FIRST_LEVEL : (Math.floor((low + high) / 2) as HskLevel) };
}

/** Words and sentences picked from all over a level. The wrong options come from the same level. */
export function buildRound(units: readonly Unit[], random: () => number): Question[] {
  const words = units.flatMap((unit) => unit.words);
  const exercises = units.flatMap((unit) => unit.ordering);
  return [
    ...shuffle(words, random)
      .slice(0, WORD_COUNT)
      .map((word) => {
        // Options of the same kind, so that a verb does not stand out among nouns.
        const alike = words.filter((other) => other.pos[0] === word.pos[0]);
        return makeChoice("meaning", word, alike.length >= 20 ? alike : words, random);
      }),
    ...shuffle(exercises, random)
      .slice(0, ORDER_COUNT)
      .map((exercise) => makeOrdering(exercise, random)),
  ];
}
