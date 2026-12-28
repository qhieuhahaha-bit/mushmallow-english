import type { HskLevel } from "@/types/content";

/** Kept apart from `index.ts` so client components can use it without loading every lesson. */
export const HSK_LEVELS: HskLevel[] = [1, 2, 3, 4, 5, 6, 7];

/** "HSK 3", or "HSK 7–9" for the last level. */
export const levelName = (level: HskLevel) => `HSK ${level === 7 ? "7–9" : level}`;

/** Parse a URL segment such as "3"; null when it is not a level this app teaches. */
export function parseLevel(segment: string): HskLevel | null {
  return HSK_LEVELS.find((level) => String(level) === segment) ?? null;
}
