import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/dal";
import { getBundle, toPublicQuestion, type PublicQuestion } from "@/lib/content/repository";
import { roadmapTestSlugs } from "@/lib/content/roadmap";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { outsideSessions } from "./roadmap-core";
import { minutesByDay, recommend, weakTags, type Recommendation } from "./mistakes-core";

export interface MistakeItem {
  question: PublicQuestion;
  exercise: { slug: string; title: string };
  tags: string[];
  timesWrong: number;
  streak: number;
  nextReviewAt: string | null;
  due: boolean;
  wrongResponse: string | null;
}

const questionIndex = cache(() => {
  const map = new Map<string, { exercise: { slug: string; title: string }; question: ReturnType<typeof toPublicQuestion> }>();
  for (const e of getBundle().exercises) {
    for (const q of e.questions) map.set(q.key, { exercise: { slug: e.slug, title: e.title }, question: toPublicQuestion(q) });
  }
  return map;
});

/** Open mistakes of the learner, due ones first; null for guests. */
export const getMistakes = cache(async (): Promise<MistakeItem[] | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const { data } = await supabase
    .from("mistakes")
    .select("skill_tags, times_wrong, streak, next_review_at, wrong_response, questions!inner(key)")
    .eq("user_id", user.id)
    .is("resolved_at", null)
    .limit(300);
  type Row = {
    skill_tags: string[];
    times_wrong: number;
    streak: number;
    next_review_at: string | null;
    wrong_response: unknown;
    questions: { key: string };
  };
  const now = Date.now();
  const index = questionIndex();
  return ((data ?? []) as unknown as Row[])
    .flatMap((r) => {
      const hit = index.get(r.questions.key);
      if (!hit) return [];
      const due = !r.next_review_at || new Date(r.next_review_at).getTime() <= now;
      return [
        {
          question: hit.question,
          exercise: hit.exercise,
          tags: r.skill_tags,
          timesWrong: r.times_wrong,
          streak: r.streak,
          nextReviewAt: r.next_review_at,
          due,
          wrongResponse: typeof r.wrong_response === "string" ? r.wrong_response : null,
        },
      ];
    })
    .sort((a, b) => Number(b.due) - Number(a.due) || b.timesWrong - a.timesWrong);
});

export interface Analytics {
  todayMinutes: number;
  targetMinutes: number;
  week: { day: string; minutes: number }[];
  weak: { tag: string; answered: number; correct: number; accuracy: number }[];
  recommendations: Recommendation[];
  dueMistakes: number;
  dueCards: number;
}

/** Numbers for the dashboard; null for guests. Study time counts the programme's timer, submitted attempts and games. */
export const getAnalytics = cache(async (): Promise<Analytics | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const since = new Date(Date.now() - 8 * 86400_000).toISOString();
  const [attempts, games, stats, done, mistakes, cards, sessions] = await Promise.all([
    supabase.from("attempts").select("submitted_at, time_spent_s").eq("user_id", user.id).gte("submitted_at", since),
    supabase.from("game_sessions").select("created_at, duration_s").eq("user_id", user.id).gte("created_at", since),
    supabase.from("user_skill_stats").select("skill_tag, answered, correct").eq("user_id", user.id),
    supabase.from("attempts").select("exercises(slug)").eq("user_id", user.id).not("submitted_at", "is", null).limit(500),
    supabase.from("mistakes").select("next_review_at").eq("user_id", user.id).is("resolved_at", null),
    supabase.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", user.id).lte("due", new Date().toISOString()),
    supabase.from("study_sessions").select("started_at, ended_at").eq("user_id", user.id).not("ended_at", "is", null).gte("started_at", since),
  ]);
  const spans = ((sessions.data ?? []) as { started_at: string; ended_at: string }[]).map((s) => ({ start: s.started_at, end: s.ended_at }));

  const rows = [
    ...outsideSessions(
      (attempts.data ?? []).flatMap((a) => (a.submitted_at ? [{ at: a.submitted_at as string, seconds: a.time_spent_s ?? 0 }] : [])),
      spans,
    ),
    ...spans.map((s) => ({ at: s.end, seconds: (new Date(s.end).getTime() - new Date(s.start).getTime()) / 1000 })),
    ...(games.data ?? []).map((g) => ({ at: g.created_at as string, seconds: g.duration_s ?? 0 })),
  ];
  const week = minutesByDay(rows, 7, new Date());
  const weak = weakTags(
    (stats.data ?? []).map((r) => ({ tag: r.skill_tag as string, answered: Number(r.answered), correct: Number(r.correct) })),
  );
  const doneSlugs = new Set(
    ((done.data ?? []) as unknown as { exercises: { slug: string } | null }[]).flatMap((r) => (r.exercises ? [r.exercises.slug] : [])),
  );
  const partOfTest = new Set([...getBundle().tests.flatMap((t) => t.parts), ...roadmapTestSlugs()]);
  const candidates = getBundle()
    .exercises.filter((e) => !partOfTest.has(e.slug))
    .map((e) => ({ slug: e.slug, title: e.title, tags: e.questions.flatMap((q) => q.skillTags ?? []) }));
  const now = Date.now();
  return {
    todayMinutes: week[week.length - 1].minutes,
    targetMinutes: user.dailyGoalMinutes,
    week,
    weak,
    recommendations: recommend(weak, candidates, doneSlugs),
    dueMistakes: (mistakes.data ?? []).filter((m) => !m.next_review_at || new Date(m.next_review_at as string).getTime() <= now).length,
    dueCards: cards.count ?? 0,
  };
});
