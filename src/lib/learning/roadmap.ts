import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/dal";
import { areaOfQuestions, getRoadmap, roadmapDays } from "@/lib/content/roadmap";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { byArea, currentDay, streakOf, type AreaResult, type DayProgress } from "./roadmap-core";

export interface RoadmapProgress {
  days: Map<number, DayProgress>;
  /** Null when all 90 days are done. */
  current: number | null;
  completed: number;
  seconds: number;
  streak: number;
}

/** The learner's place in the programme; null for guests. */
export const getRoadmapProgress = cache(async (): Promise<RoadmapProgress | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const [days, sessions] = await Promise.all([
    supabase.from("roadmap_days").select("day, done_steps, time_spent_s, completed_at").eq("user_id", user.id),
    supabase
      .from("study_sessions")
      .select("ended_at")
      .eq("user_id", user.id)
      .eq("activity", "roadmap")
      .order("started_at", { ascending: false })
      .limit(1000),
  ]);
  type Row = { day: number; done_steps: string[]; time_spent_s: number; completed_at: string | null };
  const map = new Map(
    ((days.data ?? []) as Row[]).map((r) => [
      r.day,
      { steps: r.done_steps, seconds: r.time_spent_s, completedAt: r.completed_at },
    ]),
  );
  const all = [...map.values()];
  return {
    days: map,
    current: currentDay(map),
    completed: all.filter((d) => d.completedAt).length,
    seconds: all.reduce((s, d) => s + d.seconds, 0),
    streak: streakOf(
      [
        ...((sessions.data ?? []) as { ended_at: string | null }[]).flatMap((s) => (s.ended_at ? [s.ended_at] : [])),
        ...all.flatMap((d) => (d.completedAt ? [d.completedAt] : [])),
      ],
      new Date(),
    ),
  };
});

export interface TestResult {
  score: number;
  max: number;
  at: string;
  areas: AreaResult[];
}

export interface RoadmapResults {
  /** First placement attempt: the baseline for the final comparison. */
  baseline: TestResult | null;
  /** Latest placement attempt: what recommendations follow. */
  placement: TestResult | null;
  final: TestResult | null;
  /** Best attempt of each other test of the programme. */
  tests: { day: number; titleVi: string; score: number; max: number; at: string }[];
}

/** Scores of the programme's tests, from saved attempts; null for guests. */
export const getRoadmapResults = cache(async (): Promise<RoadmapResults | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const map = getRoadmap();
  const testDays = roadmapDays().filter((d) => d.quiz && (d.type === "assessment" || d.type === "final"));

  const [main, others] = await Promise.all([
    supabase
      .from("attempts")
      .select("raw_score, max_score, submitted_at, exercises!inner(slug), attempt_answers(is_correct, questions(key))")
      .eq("user_id", user.id)
      .in("exercises.slug", [map.placement, map.final])
      .not("submitted_at", "is", null)
      .order("submitted_at"),
    supabase
      .from("attempts")
      .select("raw_score, max_score, submitted_at, exercises!inner(slug)")
      .eq("user_id", user.id)
      .in("exercises.slug", testDays.map((d) => d.quiz!))
      .not("submitted_at", "is", null)
      .order("submitted_at"),
  ]);
  type Row = {
    raw_score: number | string | null;
    max_score: number | string | null;
    submitted_at: string;
    exercises: { slug: string };
    attempt_answers?: { is_correct: boolean | null; questions: { key: string } | null }[];
  };

  const read = (slug: string) => {
    const tagOf = areaOfQuestions(slug);
    return ((main.data ?? []) as unknown as Row[])
      .filter((r) => r.exercises.slug === slug)
      .map((r): TestResult => {
        const answers = (r.attempt_answers ?? []).flatMap((a) =>
          a.questions ? [{ key: a.questions.key, correct: a.is_correct === true }] : [],
        );
        return { score: Number(r.raw_score), max: Number(r.max_score), at: r.submitted_at, areas: byArea(map.areas, answers, tagOf) };
      });
  };
  const placements = read(map.placement);
  const rows = (others.data ?? []) as unknown as Row[];
  return {
    baseline: placements[0] ?? null,
    placement: placements.at(-1) ?? null,
    final: read(map.final).at(-1) ?? null,
    tests: testDays.flatMap((d) => {
      const best = rows
        .filter((r) => r.exercises.slug === d.quiz)
        .sort((a, b) => Number(b.raw_score) - Number(a.raw_score))[0];
      return best
        ? [{ day: d.day, titleVi: d.titleVi, score: Number(best.raw_score), max: Number(best.max_score), at: best.submitted_at }]
        : [];
    }),
  };
});
