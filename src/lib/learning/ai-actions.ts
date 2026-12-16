"use server";

import { z } from "zod";

import { AI_ERROR_MESSAGE, AiError } from "@/lib/ai/provider";
import { markSpeaking, markWriting } from "@/lib/ai/marking";
import type { Feedback } from "@/lib/ai/feedback-schema";
import { getCurrentUser } from "@/lib/auth/dal";
import { findPrompt } from "@/lib/content/prompts";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Requests a learner can make each day; the database enforces it. */
const DAILY_LIMIT = { writing: 5, speaking: 10 } as const;
const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const input = z.object({
  promptSlug: z.string().regex(/^[a-z0-9-]+$/).max(80),
  text: z.string().max(8000),
  timeSpentS: z.number().int().min(0).max(86400).optional(),
  revisionOf: z.uuid().optional(),
});

export type FeedbackResult =
  | { ok: true; feedback: Feedback; saved: boolean; id: string | null; used: number; limit: number }
  | { ok: false; message: string; needLogin?: boolean };

async function run(skill: "writing" | "speaking", raw: z.input<typeof input>): Promise<FeedbackResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Nội dung gửi lên chưa hợp lệ." };
  const { promptSlug, text, timeSpentS, revisionOf } = parsed.data;

  const prompt = findPrompt(promptSlug);
  if (!prompt || prompt.skill !== skill) return { ok: false, message: "Không tìm thấy đề này." };

  const words = countWords(text);
  const [min, max] = skill === "writing" ? [30, 700] : [8, 600];
  if (words < min) {
    return {
      ok: false,
      message:
        skill === "writing"
          ? `Bài viết còn quá ngắn (${words} từ). Hãy viết ít nhất ${min} từ để AI có gì mà chữa.`
          : `Câu trả lời còn quá ngắn (${words} từ). Hãy nói thêm rồi gửi lại.`,
    };
  }
  if (words > max) return { ok: false, message: `Bài dài quá ${max} từ. Hãy rút gọn lại nhé.` };

  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) {
    return { ok: false, needLogin: !user, message: "Bạn cần đăng nhập để dùng AI chữa bài (mỗi người có số lượt miễn phí mỗi ngày)." };
  }

  const limit = DAILY_LIMIT[skill];
  const quota = await supabase.rpc("use_ai_quota", { p_feature: skill, p_limit: limit });
  if (quota.error || !quota.data) {
    return { ok: false, message: "Chưa kiểm tra được số lượt dùng AI. Bài của bạn vẫn được giữ, hãy thử lại sau." };
  }
  const q = quota.data as { allowed: boolean; used: number };
  if (!q.allowed) return { ok: false, message: `Bạn đã dùng hết ${limit} lượt chữa bài ${skill === "writing" ? "viết" : "nói"} hôm nay. Mai quay lại nhé.` };

  let result;
  try {
    result = skill === "writing" ? await markWriting(prompt, text) : await markSpeaking(prompt, text);
  } catch (e) {
    await supabase.rpc("refund_ai_quota", { p_feature: skill });
    const code = e instanceof AiError ? e.code : "unknown";
    return { ok: false, message: AI_ERROR_MESSAGE[code] };
  }

  await supabase.rpc("add_ai_tokens", { p_feature: skill, p_input: result.usage.input, p_output: result.usage.output });
  const saved =
    skill === "writing"
      ? await supabase.rpc("save_writing_submission", {
          p_prompt: promptSlug,
          p_text: text,
          p_feedback: result.feedback,
          p_model: result.model,
          p_time_spent_s: timeSpentS ?? null,
          p_revision_of: revisionOf ?? null,
        })
      : await supabase.rpc("save_speaking_submission", { p_prompt: promptSlug, p_transcript: text, p_feedback: result.feedback });
  return {
    ok: true,
    feedback: result.feedback,
    saved: !saved.error,
    id: saved.error ? null : (saved.data as string),
    used: q.used,
    limit,
  };
}

/** Marks a Writing answer with AI (Task 1 or 2), then saves it with the feedback. */
export async function getWritingFeedback(raw: z.input<typeof input>): Promise<FeedbackResult> {
  try {
    return await run("writing", raw);
  } catch {
    return { ok: false, message: AI_ERROR_MESSAGE.unknown };
  }
}

/** Marks a Speaking answer from its transcript. */
export async function getSpeakingFeedback(raw: z.input<typeof input>): Promise<FeedbackResult> {
  try {
    return await run("speaking", raw);
  } catch {
    return { ok: false, message: AI_ERROR_MESSAGE.unknown };
  }
}
