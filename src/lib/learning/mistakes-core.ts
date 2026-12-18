/** Pure helpers for the mistake notebook and the study recommendations (no server access). */

export interface TagStat {
  tag: string;
  answered: number;
  correct: number;
}

/** Tags answered at least `minAnswered` times, weakest first; only those under `below` percent. */
export function weakTags(stats: TagStat[], minAnswered = 3, below = 75): (TagStat & { accuracy: number })[] {
  return stats
    .filter((s) => s.answered >= minAnswered)
    .map((s) => ({ ...s, accuracy: Math.round((100 * s.correct) / s.answered) }))
    .filter((s) => s.accuracy < below)
    .sort((a, b) => a.accuracy - b.accuracy || b.answered - a.answered);
}

export interface Candidate {
  slug: string;
  title: string;
  tags: string[];
}

export interface Recommendation {
  slug: string;
  title: string;
  /** The weak tag that made us pick this exercise. */
  tag: string;
  accuracy: number;
}

/**
 * Next exercises for the weakest tags: for each weak tag (weakest first) the
 * exercise that covers it most, skipping exercises already done and ones
 * already picked.
 */
export function recommend(
  weak: { tag: string; accuracy: number }[],
  candidates: Candidate[],
  done: Set<string>,
  limit = 3,
): Recommendation[] {
  const out: Recommendation[] = [];
  const picked = new Set<string>();
  for (const w of weak) {
    const best = candidates
      .filter((c) => !done.has(c.slug) && !picked.has(c.slug))
      .map((c) => ({ c, n: c.tags.filter((t) => t === w.tag).length }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n || a.c.slug.localeCompare(b.c.slug))[0];
    if (!best) continue;
    picked.add(best.c.slug);
    out.push({ slug: best.c.slug, title: best.c.title, tag: w.tag, accuracy: w.accuracy });
    if (out.length >= limit) break;
  }
  return out;
}

/** Minutes studied per day for the last `days` days (oldest first), from [date, seconds] pairs. */
export function minutesByDay(rows: { at: string; seconds: number }[], days: number, today: Date): { day: string; minutes: number }[] {
  const key = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10); // Vietnam time
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(key(new Date(r.at)), (totals.get(key(new Date(r.at))) ?? 0) + r.seconds);
  return Array.from({ length: days }, (_, i) => {
    const day = key(new Date(today.getTime() - (days - 1 - i) * 86400_000));
    return { day, minutes: Math.round((totals.get(day) ?? 0) / 60) };
  });
}
