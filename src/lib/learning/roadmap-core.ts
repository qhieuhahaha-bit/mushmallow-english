/** Pure rules of the 90-day programme: steps of a day, current day, streak, results by area. */
import type { RoadmapDay } from "@/lib/content/schema";

export const PROGRAMME_DAYS = 90;

export const STEP_IDS = [
  "review",
  "revise_words",
  "revise_collocations",
  "errors",
  "grammar",
  "quiz",
  "vocabulary",
  "collocations",
  "writing",
  "speaking",
] as const;
export type StepId = (typeof STEP_IDS)[number];

export interface StepInfo {
  id: StepId;
  title: string;
  minutes: number;
}

/**
 * What a day asks for, in study order. A normal day adds up to 30 minutes:
 * review 5, grammar 8 (lesson and mini-test), words and collocations 7, speaking 10.
 */
export function stepsOf(day: RoadmapDay): StepInfo[] {
  const steps: StepInfo[] = [];
  const add = (id: StepId, title: string, minutes: number) => steps.push({ id, title, minutes });

  if (day.type === "learn" || day.type === "vocabulary") add("review", "Ôn từ đến hạn", 5);
  if (day.review && day.type !== "assessment") {
    const { only } = day.review;
    if (only === "words" || (!only && day.type === "review")) add("revise_words", "Ôn từ vựng đã học", only ? 12 : 6);
    if (only === "collocations" || (!only && day.type === "review")) {
      add("revise_collocations", "Ôn collocation đã học", only ? 12 : 6);
    }
    if (!only) add("errors", "Xem lại lỗi thường gặp", 8);
  }
  if (day.lesson) {
    const speakingLesson = day.type === "learn" && day.lesson.includes("-speaking-");
    add("grammar", speakingLesson ? "Kỹ năng Speaking" : day.type === "consolidation" ? "Bài học" : "Ngữ pháp", 5);
  }
  // A mini-test on the day's new words comes after them; a grammar one follows the lesson.
  const wordQuiz = day.type === "vocabulary" || (day.quiz?.endsWith("-vocab") ?? false);
  if (day.quiz && !wordQuiz) {
    if (day.type === "assessment") add("quiz", "Bài kiểm tra", 15);
    else if (day.type === "final") add("quiz", "Bài kiểm tra", 20);
    else add("quiz", "Mini-test", day.type === "consolidation" ? 8 : 3);
  }
  if (day.vocab?.words.length) add("vocabulary", "Từ vựng mới", 4);
  if (day.vocab && day.vocab.collocations.length + day.vocab.phrasalVerbs.length > 0) {
    add("collocations", day.vocab.collocations.length ? "Collocation mới" : "Phrasal verb mới", 3);
  }
  if (day.quiz && wordQuiz) add("quiz", "Mini-test", day.type === "vocabulary" ? 8 : 3);
  if (day.paraphrase.length) add("writing", "Viết lại câu", 5);
  if (day.speaking) add("speaking", "Speaking", 10);
  return steps;
}

export interface DayProgress {
  steps: string[];
  seconds: number;
  completedAt: string | null;
}

/** The lowest day not finished yet; null when all 90 are done. The programme is self-paced. */
export function currentDay(progress: Map<number, DayProgress>): number | null {
  for (let d = 1; d <= PROGRAMME_DAYS; d++) if (!progress.get(d)?.completedAt) return d;
  return null;
}

const vnDay = (t: number) => new Date(t + 7 * 3600_000).toISOString().slice(0, 10);

/** Days in a row with study (Vietnam time). Today counts once studied; a missing today does not break it yet. */
export function streakOf(times: string[], now: Date): number {
  const days = new Set(times.map((t) => vnDay(new Date(t).getTime())));
  let t = now.getTime();
  if (!days.has(vnDay(t))) t -= 86400_000;
  let n = 0;
  while (days.has(vnDay(t))) {
    n++;
    t -= 86400_000;
  }
  return n;
}

export interface AreaResult {
  tag: string;
  title: string;
  correct: number;
  total: number;
}

/** Correct answers per area of a placement or final test. */
export function byArea(
  areas: { tag: string; titleVi: string }[],
  answers: { key: string; correct: boolean }[],
  tagOf: Record<string, string>,
): AreaResult[] {
  return areas.map(({ tag, titleVi }) => {
    const mine = answers.filter((a) => tagOf[a.key] === tag);
    return { tag, title: titleVi, correct: mine.filter((a) => a.correct).length, total: mine.length };
  });
}

/** Areas to work on first: at most two thirds right, weakest first. */
export function weakAreas(results: AreaResult[]): AreaResult[] {
  return results
    .filter((r) => r.total > 0 && r.correct / r.total <= 0.67)
    .sort((a, b) => a.correct / a.total - b.correct / b.total);
}

/** Drops exercise time already counted inside a study session, so minutes are not doubled. */
export function outsideSessions<T extends { at: string }>(rows: T[], sessions: { start: string; end: string }[]): T[] {
  const GRACE = 5 * 60_000; // the timer saves about once a minute
  const spans = sessions.map((s) => [new Date(s.start).getTime(), new Date(s.end).getTime() + GRACE]);
  return rows.filter((r) => {
    const t = new Date(r.at).getTime();
    return !spans.some(([a, b]) => t >= a && t <= b);
  });
}

/** At most `max` items, taken evenly across the list, so a long revision still touches every week. */
export function spread<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items;
  return Array.from({ length: max }, (_, i) => items[Math.floor((i * items.length) / max)]);
}
