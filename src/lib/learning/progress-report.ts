import "server-only";

import { getCurrentUser } from "@/lib/auth/dal";
import { getSpeakingHistory, type SpeakingRecord } from "@/lib/learning/speaking";
import { recurringErrors, type SessionText } from "@/lib/speaking/core";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { isMastered } from "./notebook-core";
import { addDays, mondayOf, tagChanges, vietnamDay, type DayRow, type TagChange } from "./progress-core";
import { getReviewCards } from "./vocab";

/** Weeks shown in the calendar. */
export const WEEKS = 26;

export interface ProgressReport {
  today: string;
  goalMinutes: number;
  /** Days with activity since the first Monday of the calendar. */
  rows: DayRow[];
  /** Last 30 days against the 30 before. */
  tags: TagChange[];
  cards: { words: number; wordsMastered: number; collocations: number; collocationsMastered: number };
  speakingErrors: ReturnType<typeof recurringErrors>;
}

/** Answers marked by the studio, in the shape the pattern finders read. */
export const studioSessions = (history: SpeakingRecord[]): SessionText[] =>
  history.map((h) => ({ text: h.text, feedback: h.feedback && "kind" in h.feedback && h.feedback.kind === "speaking_studio" ? h.feedback : null }));

/** Everything the progress page shows; null for guests. Throws if the numbers cannot be loaded, so none are invented. */
export async function getProgressReport(): Promise<ProgressReport | null> {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const now = new Date();
  const today = vietnamDay(now);
  const from = addDays(mondayOf(today), -7 * (WEEKS - 1));
  const ago = (days: number) => new Date(now.getTime() - days * 86400_000).toISOString();
  const [days, recent, before, cards, history] = await Promise.all([
    supabase.rpc("learning_days", { p_from: from }),
    supabase.rpc("skill_accuracy", { p_from: ago(30), p_to: now.toISOString() }),
    supabase.rpc("skill_accuracy", { p_from: ago(60), p_to: ago(30) }),
    getReviewCards(),
    getSpeakingHistory(),
  ]);
  if (days.error) throw new Error("learning_days failed");
  const num = (v: unknown) => Number(v ?? 0);
  const orNull = (v: unknown) => (v == null ? null : Number(v));
  const rows = ((days.data ?? []) as Record<string, unknown>[]).map(
    (r): DayRow => ({
      day: String(r.day),
      seconds: num(r.seconds),
      lessons: num(r.lessons),
      newWords: num(r.new_words),
      newCollocations: num(r.new_collocations),
      reviews: num(r.reviews),
      recallTotal: num(r.recall_total),
      recallOk: num(r.recall_ok),
      attempts: num(r.attempts),
      scoreAvg: orNull(r.score_avg),
      grammarTotal: num(r.grammar_total),
      grammarOk: num(r.grammar_ok),
      speaking: num(r.speaking),
      speakingBand: orNull(r.speaking_band),
    }),
  );
  const accuracy = (d: unknown) =>
    ((d ?? []) as { skill_tag: string; answered: unknown; correct: unknown }[])
      .filter((r) => r.skill_tag.startsWith("grammar."))
      .map((r) => ({ tag: r.skill_tag, answered: num(r.answered), correct: num(r.correct) }));
  const library = (cards ?? []).filter((c) => !c.item.entryId && c.srs.reps > 0);
  const collocations = library.filter((c) => c.item.ref.type === "collocation");
  const words = library.filter((c) => c.item.ref.type !== "collocation");
  return {
    today,
    goalMinutes: user.dailyGoalMinutes,
    rows,
    tags: tagChanges(accuracy(recent.data), accuracy(before.data)),
    cards: {
      words: words.length,
      wordsMastered: words.filter(isMastered).length,
      collocations: collocations.length,
      collocationsMastered: collocations.filter(isMastered).length,
    },
    speakingErrors: recurringErrors(studioSessions(history ?? [])),
  };
}
