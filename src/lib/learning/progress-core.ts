/** Totals for the progress page (pure). A `day` is a Vietnam calendar date, YYYY-MM-DD. */
export interface DayRow {
  day: string;
  seconds: number;
  lessons: number;
  newWords: number;
  newCollocations: number;
  reviews: number;
  recallTotal: number;
  recallOk: number;
  attempts: number;
  scoreAvg: number | null;
  grammarTotal: number;
  grammarOk: number;
  speaking: number;
  speakingBand: number | null;
}

export interface Totals {
  minutes: number;
  lessons: number;
  newWords: number;
  newCollocations: number;
  reviews: number;
  attempts: number;
  /** Average exercise score out of 10. */
  score: number | null;
  /** Percentages; null when nothing was answered. */
  grammar: number | null;
  retention: number | null;
  speaking: number;
  band: number | null;
  activeDays: number;
}

const pct = (ok: number, total: number) => (total > 0 ? Math.round((100 * ok) / total) : null);
const sum = (rows: DayRow[], key: "seconds" | "lessons" | "newWords" | "newCollocations" | "reviews" | "recallTotal" | "recallOk" | "attempts" | "grammarTotal" | "grammarOk" | "speaking") =>
  rows.reduce((s, r) => s + r[key], 0);

export function totals(rows: DayRow[]): Totals {
  const scored = rows.filter((r) => r.scoreAvg !== null && r.attempts > 0);
  const bands = rows.filter((r) => r.speakingBand !== null);
  return {
    minutes: Math.round(sum(rows, "seconds") / 60),
    lessons: sum(rows, "lessons"),
    newWords: sum(rows, "newWords"),
    newCollocations: sum(rows, "newCollocations"),
    reviews: sum(rows, "reviews"),
    attempts: sum(rows, "attempts"),
    score: scored.length ? scored.reduce((s, r) => s + r.scoreAvg! * r.attempts, 0) / sum(scored, "attempts") : null,
    grammar: pct(sum(rows, "grammarOk"), sum(rows, "grammarTotal")),
    retention: pct(sum(rows, "recallOk"), sum(rows, "recallTotal")),
    speaking: sum(rows, "speaking"),
    band: bands.length ? bands.reduce((s, r) => s + r.speakingBand!, 0) / bands.length : null,
    activeDays: rows.filter((r) => r.seconds > 0 || r.attempts > 0 || r.speaking > 0 || r.lessons > 0).length,
  };
}

export const vietnamDay = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** The Monday on or before a day. */
export function mondayOf(day: string): string {
  return addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
}

export const between = (rows: DayRow[], from: string, to: string) => rows.filter((r) => r.day >= from && r.day <= to);

/** The last `n` weeks, Monday to Sunday, oldest first; the last one is the current week. */
export function byWeek(rows: DayRow[], today: string, n: number): { from: string; totals: Totals }[] {
  const monday = mondayOf(today);
  return Array.from({ length: n }, (_, i) => {
    const from = addDays(monday, -7 * (n - 1 - i));
    return { from, totals: totals(between(rows, from, addDays(from, 6))) };
  });
}

export interface TagChange {
  tag: string;
  answered: number;
  accuracy: number;
  /** Points gained since the period before; null without enough answers then. */
  change: number | null;
}

type Accuracy = { tag: string; answered: number; correct: number };

/** Accuracy per topic now and how it moved. Topics with fewer than 5 answers are left out. */
export function tagChanges(now: Accuracy[], before: Accuracy[]): TagChange[] {
  const old = new Map(before.filter((b) => b.answered >= 5).map((b) => [b.tag, (100 * b.correct) / b.answered]));
  return now
    .filter((n) => n.answered >= 5)
    .map((n) => {
      const accuracy = Math.round((100 * n.correct) / n.answered);
      const past = old.get(n.tag);
      return { tag: n.tag, answered: n.answered, accuracy, change: past === undefined ? null : accuracy - Math.round(past) };
    })
    .sort((a, b) => a.accuracy - b.accuracy);
}
