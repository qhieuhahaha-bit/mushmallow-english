import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { outsideSessions } from "./roadmap-core";

export interface LearnerStats {
  lessonsCompleted: number;
  attempts: number;
  averageScore: number | null;
  openMistakes: number;
  studySeconds: number;
  recent: { exerciseSlug: string; title: string; scaled: number | null; submittedAt: string }[];
}

/** Real numbers for the signed-in learner; null for guests. */
export const getLearnerStats = cache(async (): Promise<LearnerStats | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;

  const [lessons, attempts, mistakes, sessions] = await Promise.all([
    supabase.from("lesson_progress").select("status, time_spent_s").eq("user_id", user.id),
    supabase
      .from("attempts")
      .select("scaled_score, time_spent_s, submitted_at, exercises(slug, title)")
      .eq("user_id", user.id)
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(200),
    supabase
      .from("mistakes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("resolved_at", null),
    supabase.from("study_sessions").select("started_at, ended_at").eq("user_id", user.id).not("ended_at", "is", null).limit(1000),
  ]);
  const spans = ((sessions.data ?? []) as { started_at: string; ended_at: string }[]).map((s) => ({
    start: s.started_at,
    end: s.ended_at,
  }));

  const lessonRows = lessons.data ?? [];
  type AttemptRow = {
    scaled_score: number | string | null;
    time_spent_s: number | null;
    submitted_at: string;
    exercises: { slug: string; title: string } | null;
  };
  const attemptRows = (attempts.data ?? []) as unknown as AttemptRow[];
  const scores = attemptRows
    .map((a) => a.scaled_score)
    .filter((s) => s != null)
    .map(Number);

  return {
    lessonsCompleted: lessonRows.filter((l) => l.status === "completed").length,
    attempts: attemptRows.length,
    averageScore: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
    openMistakes: mistakes.count ?? 0,
    studySeconds:
      lessonRows.reduce((s, l) => s + (l.time_spent_s ?? 0), 0) +
      outsideSessions(
        attemptRows.map((a) => ({ at: a.submitted_at, seconds: a.time_spent_s ?? 0 })),
        spans,
      ).reduce((s, a) => s + a.seconds, 0) +
      Math.round(spans.reduce((s, x) => s + (new Date(x.end).getTime() - new Date(x.start).getTime()) / 1000, 0)),
    recent: attemptRows.slice(0, 5).flatMap((a) =>
      a.exercises
        ? [
            {
              exerciseSlug: a.exercises.slug,
              title: a.exercises.title,
              scaled: a.scaled_score == null ? null : Number(a.scaled_score),
              submittedAt: a.submitted_at,
            },
          ]
        : [],
    ),
  };
});

/** Status of one lesson for the signed-in learner. */
export async function getLessonStatus(slug: string): Promise<"guest" | "not_started" | "in_progress" | "completed"> {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return "guest";
  const { data } = await supabase
    .from("lesson_progress")
    .select("status, lessons!inner(slug)")
    .eq("user_id", user.id)
    .eq("lessons.slug", slug)
    .maybeSingle<{ status: "in_progress" | "completed" }>();
  return data?.status ?? "not_started";
}

/** Slugs of lessons the learner has completed, for ticks on section lists. */
export async function getCompletedLessonSlugs(): Promise<Set<string>> {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return new Set();
  const { data } = await supabase
    .from("lesson_progress")
    .select("lessons!inner(slug)")
    .eq("user_id", user.id)
    .eq("status", "completed");
  return new Set(((data ?? []) as unknown as { lessons: { slug: string } }[]).map((r) => r.lessons.slug));
}
