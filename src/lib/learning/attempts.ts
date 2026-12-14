import "server-only";

import { cache } from "react";

import type { GradedQuestion } from "@/lib/learning/actions";
import { getCurrentUser } from "@/lib/auth/dal";
import { getBundle, toPublicQuestion } from "@/lib/content/repository";
import type { ExerciseFile as Exercise, Question } from "@/lib/content/schema";
import { findTest, type LoadedTest } from "@/lib/content/tests";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AttemptSummary {
  id: string;
  kind: "test" | "exercise";
  slug: string;
  title: string;
  testType: string | null;
  submittedAt: string;
  score: number | null;
  max: number | null;
  scaled: number | null;
  band: number | null;
  timeSpentS: number | null;
}

type AttemptRow = {
  id: string;
  submitted_at: string;
  raw_score: number | string | null;
  max_score: number | string | null;
  scaled_score: number | string | null;
  band_estimate: number | string | null;
  time_spent_s: number | null;
  tests: { slug: string; title: string; test_type: string } | null;
  exercises: { slug: string; title: string } | null;
};

const num = (v: number | string | null) => (v == null ? null : Number(v));

function summary(a: AttemptRow): AttemptSummary | null {
  const target = a.tests ?? a.exercises;
  if (!target) return null;
  return {
    id: a.id,
    kind: a.tests ? "test" : "exercise",
    slug: target.slug,
    title: target.title,
    testType: a.tests?.test_type ?? null,
    submittedAt: a.submitted_at,
    score: num(a.raw_score),
    max: num(a.max_score),
    scaled: num(a.scaled_score),
    band: num(a.band_estimate),
    timeSpentS: a.time_spent_s,
  };
}

const SELECT =
  "id, submitted_at, raw_score, max_score, scaled_score, band_estimate, time_spent_s, tests(slug, title, test_type), exercises(slug, title)";

/** The learner's submitted test attempts, newest first; null for guests. */
export const getTestHistory = cache(async (): Promise<AttemptSummary[] | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const { data } = await supabase
    .from("attempts")
    .select(SELECT)
    .eq("user_id", user.id)
    .eq("mode", "exam")
    .not("submitted_at", "is", null)
    .order("submitted_at", { ascending: false })
    .limit(100);
  return ((data ?? []) as unknown as AttemptRow[]).flatMap((a) => summary(a) ?? []);
});

/** Accuracy per skill tag over every graded answer of the learner. */
export const getSkillStats = cache(async (): Promise<Record<string, { total: number; correct: number }> | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const { data } = await supabase
    .from("user_skill_stats")
    .select("skill_tag, answered, correct")
    .eq("user_id", user.id);
  return Object.fromEntries(
    (data ?? []).map((r) => [r.skill_tag as string, { total: Number(r.answered), correct: Number(r.correct) }]),
  );
});

/** The answer shown to the learner after grading, in the same words the grader returns. */
export function displayAnswer(q: Question): string {
  return Array.isArray(q.answer) ? q.answer[0] : q.answer;
}

export interface AttemptReview {
  attempt: AttemptSummary;
  test: LoadedTest | null;
  sections: { slug: string; title: string; exercise: Exercise; questions: ReturnType<typeof toPublicQuestion>[] }[];
  graded: Record<string, GradedQuestion>;
  flagged: string[];
}

/** One attempt of the signed-in learner with every question, their answer and the explanation. */
export async function getAttemptReview(id: string): Promise<AttemptReview | null> {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await supabase.from("attempts").select(SELECT).eq("id", id).eq("user_id", user.id).maybeSingle();
  const attempt = data ? summary(data as unknown as AttemptRow) : null;
  if (!attempt) return null;

  const test = attempt.kind === "test" ? findTest(attempt.slug) : null;
  const exercises = test ? test.partFiles : getBundle().exercises.filter((e) => e.slug === attempt.slug);
  if (!exercises.length) return null;

  const { data: answers } = await supabase
    .from("attempt_answers")
    .select("response, is_correct, flagged, questions(key)")
    .eq("attempt_id", id);
  type AnswerRow = {
    response: unknown;
    is_correct: boolean | null;
    flagged: boolean;
    questions: { key: string } | null;
  };
  const byKey = new Map(
    ((answers ?? []) as unknown as AnswerRow[]).flatMap((a) => (a.questions ? [[a.questions.key, a] as const] : [])),
  );

  const graded: Record<string, GradedQuestion> = {};
  for (const e of exercises) {
    for (const q of e.questions) {
      const a = byKey.get(q.key);
      graded[q.key] = {
        key: q.key,
        given: typeof a?.response === "string" ? a.response : null,
        correct: a?.is_correct ?? false,
        answer: displayAnswer(q),
        explanation: q.explanationVi,
        evidence: q.evidence ?? null,
      };
    }
  }
  return {
    attempt,
    test,
    sections: exercises.map((e) => ({
      slug: e.slug,
      title: e.title,
      exercise: e,
      questions: e.questions.map(toPublicQuestion),
    })),
    graded,
    flagged: [...byKey].filter(([, a]) => a.flagged).map(([k]) => k),
  };
}
