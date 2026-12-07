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
