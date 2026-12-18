"use server";

import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface GradedQuestion {
  key: string;
  given: string | null;
  correct: boolean;
  answer: string | null;
  explanation: string;
  /** Where the answer is: a paragraph label (reading) or segment id (listening). */
  evidence?: { ref: string; quote: string } | null;
}

export type GradeResult =
  | {
      ok: true;
      score: number;
      max: number;
      saved: boolean;
      results: GradedQuestion[];
      /** Estimated IELTS band, for reading and listening practice only. */
      band: number | null;
      skill: "reading" | "listening" | null;
      /** True for a full IELTS test (40 questions), so the band needs no "short test" warning. */
      fullTest?: boolean;
    }
  | { ok: false; message: string };

const gradeInput = z.object({
  exercise: z.string().regex(/^[a-z0-9-]+$/),
  responses: z.record(z.string().regex(/^[a-z0-9-]+$/), z.string().max(500)),
  timeSpentS: z.number().int().min(0).max(86400).optional(),
});

/**
 * Grades in the database (grade_exercise), so the answer key never reaches the
 * browser. Guests get a result; signed-in learners also get it saved.
 */
export async function gradeExercise(input: z.input<typeof gradeInput>): Promise<GradeResult> {
  const parsed = gradeInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Bài làm không hợp lệ." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Chưa kết nối máy chủ chấm bài. Vui lòng thử lại sau." };

  const { exercise, responses, timeSpentS } = parsed.data;
  const { data, error } = await supabase.rpc("grade_exercise", {
    p_exercise: exercise,
    p_responses: responses,
    p_time_spent_s: timeSpentS ?? null,
  });
  if (error || !data) {
    if (error?.code === "P0002") return { ok: false, message: "Bài tập này chưa có trên máy chủ chấm bài." };
    return { ok: false, message: "Không chấm được bài lúc này. Bạn kiểm tra kết nối mạng rồi thử lại nhé." };
  }
  const result = data as {
    score: number;
    max: number;
    saved: boolean;
    results: GradedQuestion[];
    band?: number | null;
    skill?: "reading" | "listening" | null;
  };
  return {
    ok: true,
    score: Number(result.score),
    max: Number(result.max),
    saved: result.saved,
    results: result.results,
    band: result.band == null ? null : Number(result.band),
    skill: result.skill ?? null,
  };
}

const key = z.string().regex(/^[a-z0-9-]+$/);
const testInput = z.object({
  test: key,
  responses: z.record(key, z.string().max(500)),
  timeSpentS: z.number().int().min(0).max(86400).optional(),
  flags: z.array(key).max(200).optional(),
});

export type TestGradeResult =
  | (Extract<GradeResult, { ok: true }> & {
      attempt: string | null;
      /** Correct / total per skill tag, for the weakness map. */
      tags: Record<string, { correct: number; total: number }>;
      /** IELTS band per skill (a mock has two). */
      bands: Record<string, number>;
    })
  | { ok: false; message: string; offline?: boolean };

/**
 * Grades a whole test in the database (grade_test): one attempt, a 10-point
 * score or an IELTS band, and a breakdown by skill tag. Guests get the result
 * without saving.
 */
export async function gradeTest(input: z.input<typeof testInput>): Promise<TestGradeResult> {
  const parsed = testInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Bài làm không hợp lệ." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Chưa kết nối máy chủ chấm bài. Vui lòng thử lại sau." };

  const { test, responses, timeSpentS, flags } = parsed.data;
  const { data, error } = await supabase.rpc("grade_test", {
    p_test: test,
    p_responses: responses,
    p_time_spent_s: timeSpentS ?? null,
    p_flags: flags ?? [],
  });
  if (error || !data) {
    if (error?.code === "P0002") return { ok: false, message: "Đề này chưa có trên máy chủ chấm bài." };
    return { ok: false, message: "Không chấm được bài lúc này. Bài làm vẫn được giữ trên máy, bạn thử nộp lại nhé." };
  }
  const r = data as {
    attempt: string | null;
    score: number;
    max: number;
    saved: boolean;
    band: number | null;
    bands: Record<string, number> | null;
    skill: "reading" | "listening" | null;
    tags: Record<string, { correct: number; total: number }> | null;
    results: GradedQuestion[];
  };
  return {
    ok: true,
    attempt: r.attempt,
    score: Number(r.score),
    max: Number(r.max),
    saved: r.saved,
    results: r.results,
    band: r.band == null ? null : Number(r.band),
    bands: Object.fromEntries(Object.entries(r.bands ?? {}).map(([k, v]) => [k, Number(v)])),
    skill: r.skill ?? null,
    tags: r.tags ?? {},
    fullTest: true,
  };
}

export type ProgressResult = { ok: true; status: "completed" | "in_progress" } | { ok: false; message: string };

/** Marks a lesson as studied (or not) for the signed-in learner. */
export async function setLessonCompleted(slug: string, completed: boolean): Promise<ProgressResult> {
  if (!/^[a-z0-9-]+$/.test(slug)) return { ok: false, message: "Bài học không hợp lệ." };
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return { ok: false, message: "Bạn cần đăng nhập để lưu tiến độ." };

  const { data: lesson } = await supabase.from("lessons").select("id").eq("slug", slug).maybeSingle<{ id: string }>();
  if (!lesson) return { ok: false, message: "Bài học này chưa có trên máy chủ." };

  const status = completed ? "completed" : "in_progress";
  const { error } = await supabase.from("lesson_progress").upsert(
    {
      user_id: user.id,
      lesson_id: lesson.id,
      status,
      percent: completed ? 100 : 50,
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" },
  );
  if (error) return { ok: false, message: "Không lưu được tiến độ. Vui lòng thử lại." };
  return { ok: true, status };
}

const reviewInput = z.object({ question: key, response: z.string().max(500) });

export type ReviewResult =
  | { ok: true; graded: GradedQuestion; streak: number; resolved: boolean; nextReviewAt: string | null }
  | { ok: false; message: string };

/** Re-answers one question from the mistake notebook; the database schedules the next review. */
export async function reviewMistake(input: z.input<typeof reviewInput>): Promise<ReviewResult> {
  const parsed = reviewInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Câu trả lời không hợp lệ." };
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return { ok: false, message: "Bạn cần đăng nhập để ôn sổ lỗi sai." };
  const { data, error } = await supabase.rpc("review_mistake", { p_question: parsed.data.question, p_response: parsed.data.response });
  if (error || !data) return { ok: false, message: "Không chấm được lúc này. Bạn thử lại sau nhé." };
  const r = data as { key: string; given: string | null; correct: boolean; answer: string | null; explanation: string; streak: number; resolved: boolean; nextReviewAt: string | null };
  return {
    ok: true,
    graded: { key: r.key, given: r.given, correct: r.correct, answer: r.answer, explanation: r.explanation },
    streak: r.streak,
    resolved: r.resolved,
    nextReviewAt: r.nextReviewAt,
  };
}
