import { FOUNDATION_SECTIONS } from "@/data/foundation/sections";
import { LESSON_TABS } from "@/lib/progress";
import type { DailyCounts, ProgressState, UnitProgress } from "@/types/progress";

/** JSON with sorted keys: PostgreSQL does not keep the key order of what it stores. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) =>
    typeof v === "object" && v !== null && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  );
}

/** The value changed last. A tie is settled by content, so every device picks the same one. */
function latest<T>(a: T, b: T, changedAt: (value: T) => string | null | undefined): T {
  const [timeA, timeB] = [changedAt(a) ?? "", changedAt(b) ?? ""];
  if (timeA !== timeB) return timeA > timeB ? a : b;
  return canonical(a) >= canonical(b) ? a : b;
}

/** A value known to one side only is merged with itself, which puts it in the same form as the others. */
function mergeRecords<T>(a: Record<string, T>, b: Record<string, T>, merge: (a: T, b: T) => T): Record<string, T> {
  const entries = Object.entries({ ...b, ...a });
  return Object.fromEntries(entries.map(([key, value]) => [key, merge(value, b[key] ?? value)]));
}

function mergeUnits(a: UnitProgress, b: UnitProgress): UnitProgress {
  const scores = [a.bestScore, b.bestScore].filter((score) => score !== null);
  return {
    ...latest(a, b, (unit) => unit.openedAt),
    completedTabs: LESSON_TABS.filter((tab) => a.completedTabs.includes(tab) || b.completedTabs.includes(tab)),
    bestScore: scores.length > 0 ? Math.max(...scores) : null,
  };
}

/** The higher count, not the sum: both sides may already hold the same work from an earlier merge. */
const mergeDays = (a: DailyCounts, b: DailyCounts): DailyCounts => ({
  words: Math.max(a.words, b.words),
  characters: Math.max(a.characters, b.characters),
  games: Math.max(a.games, b.games),
});

/**
 * Combine what two devices know. Nothing learnt on either one is lost, the order of the arguments does
 * not matter, and merging twice changes nothing, so devices settle on the same state.
 */
export function mergeProgress(a: ProgressState, b: ProgressState): ProgressState {
  const changedAt = mergeRecords<string>(a.foundationChangedAt ?? {}, b.foundationChangedAt ?? {}, (x, y) =>
    x > y ? x : y,
  );
  const foundation = FOUNDATION_SECTIONS.map(({ id }) => id).filter((id) => {
    const [timeA, timeB] = [a.foundationChangedAt?.[id] ?? "", b.foundationChangedAt?.[id] ?? ""];
    if (timeA === timeB) return a.foundation.includes(id) || b.foundation.includes(id);
    return (timeA > timeB ? a : b).foundation.includes(id);
  });
  const byKey = (state: ProgressState) =>
    Object.fromEntries(state.exams.map((exam) => [`${exam.finishedAt} ${exam.examId}`, exam]));
  const exams = mergeRecords(byKey(a), byKey(b), (x, y) => latest(x, y, (exam) => exam.savedAt));
  const { lastPath, lastPathAt } = latest(a, b, (state) => state.lastPathAt ?? (state.lastPath && "0"));

  return {
    version: 1,
    lastPath,
    ...(lastPathAt && { lastPathAt }),
    foundation,
    foundationChangedAt: changedAt,
    units: mergeRecords(a.units, b.units, mergeUnits),
    cards: mergeRecords(a.cards, b.cards, (x, y) => latest(x, y, (card) => card.lastReviewed)),
    activeDays: [...new Set([...a.activeDays, ...b.activeDays])].sort(),
    exams: Object.keys(exams)
      .sort()
      .flatMap((key) => exams[key] ?? []),
    daily: mergeRecords(a.daily, b.daily, mergeDays),
    stories: [...new Set([...a.stories, ...b.stories])].sort(),
    mistakes: mergeRecords(a.mistakes, b.mistakes, (x, y) => latest(x, y, (mistake) => mistake.at)),
    bestGames: mergeRecords<number>(a.bestGames, b.bestGames, Math.max),
  };
}
