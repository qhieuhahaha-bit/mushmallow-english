"use server";

import { z } from "zod";

import { askNextQuestion, markSpeakingStudio, writeModelAnswers, type SpeakingTask } from "@/lib/ai/speaking";
import { AI_ERROR_MESSAGE, aiConfigured, AiError } from "@/lib/ai/provider";
import { turnsText, type ModelAnswers, type SpeakingTurn, type SpeechMetrics, type StudioFeedback } from "@/lib/ai/speaking-schema";
import { getCurrentUser } from "@/lib/auth/dal";
import { findPrompt } from "@/lib/content/prompts";
import { countWords } from "@/lib/speaking/core";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Requests a learner can make each day; the database enforces it. */
const LIMIT = { speaking: 10, model_answers: 10, examiner: 60 } as const;
type Feature = keyof typeof LIMIT;

type Fail = { ok: false; message: string; needLogin?: boolean };
const GUEST: Fail = { ok: false, needLogin: true, message: "Bạn cần đăng nhập để lưu bài nói và nhận phân tích." };
const FAILED: Fail = { ok: false, message: "Không lưu được lúc này. Bài nói vẫn còn trên trang, bạn thử lại nhé." };
const BAD: Fail = { ok: false, message: "Nội dung gửi lên chưa hợp lệ." };

async function session() {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  return user && supabase ? { user, supabase } : null;
}
type Session = NonNullable<Awaited<ReturnType<typeof session>>>;

/** Runs one AI call inside the daily allowance; a failed call gives the slot back. */
async function withQuota<T extends { usage: { input: number; output: number } }>(
  { supabase }: Session,
  feature: Feature,
  call: () => Promise<T>,
): Promise<{ ok: true; result: T; used: number; limit: number } | Fail> {
  if (!aiConfigured()) return { ok: false, message: AI_ERROR_MESSAGE.not_configured };
  const limit = LIMIT[feature];
  const quota = await supabase.rpc("use_ai_quota", { p_feature: feature, p_limit: limit });
  if (quota.error || !quota.data) return { ok: false, message: "Chưa kiểm tra được số lượt dùng AI. Bạn thử lại sau nhé." };
  const q = quota.data as { allowed: boolean; used: number };
  if (!q.allowed) return { ok: false, message: `Bạn đã dùng hết ${limit} lượt AI cho phần này hôm nay. Mai quay lại nhé.` };
  try {
    const result = await call();
    await supabase.rpc("add_ai_tokens", { p_feature: feature, p_input: result.usage.input, p_output: result.usage.output });
    return { ok: true, result, used: q.used, limit };
  } catch (e) {
    await supabase.rpc("refund_ai_quota", { p_feature: feature });
    return { ok: false, message: AI_ERROR_MESSAGE[e instanceof AiError ? e.code : "unknown"] };
  }
}

const slug = z.string().regex(/^[a-z0-9-]+$/).max(80);
const audioPath = z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webm|ogg|m4a|wav)$/);
const text = z.string().max(8000);
const metrics = z.object({
  words: z.number().int().min(0).max(20000),
  seconds: z.number().min(0).max(7200),
  wordsPerMinute: z.number().min(0).max(1000).nullable(),
  longPauses: z.number().int().min(0).max(10000).nullable(),
  longestPauseS: z.number().min(0).max(7200).nullable(),
});
const saveInput = z.object({
  mode: z.enum(["practice", "mock", "examiner"]),
  promptSlug: slug.optional(),
  title: z.string().min(1).max(200),
  /** What the recogniser heard; empty when the learner typed the answer. */
  heard: text,
  /** What the learner sends, after fixing recognition slips. */
  text,
  turns: z
    .array(
      z.object({
        part: z.union([z.literal(1), z.literal(2), z.literal(3)]),
        question: z.string().min(1).max(1500),
        answer: z.string().max(5000),
        heard: z.string().max(5000).optional(),
        audio: audioPath.nullish(),
      }),
    )
    .max(20)
    .optional(),
  durationS: z.number().int().min(0).max(7200),
  metrics: metrics.nullable(),
  provider: z.enum(["azure", "browser", "typed"]),
  audio: audioPath.nullish(),
  /** Off inside the 90-day programme, whose own timer already counts the time. */
  logTime: z.boolean(),
});
export type SaveSpeakingInput = z.input<typeof saveInput>;

/** Stores the learner's answer before any marking, so a failed AI call never loses it. */
export async function saveSpeaking(raw: SaveSpeakingInput): Promise<{ ok: true; id: string } | Fail> {
  const parsed = saveInput.safeParse(raw);
  if (!parsed.success) return BAD;
  const d = parsed.data;
  const answer = d.turns ? turnsText(d.turns) : d.text.trim();
  if (countWords(answer) < 8) return { ok: false, message: "Câu trả lời còn quá ngắn. Hãy nói thêm rồi gửi lại nhé." };
  if (countWords(answer) > 2500) return { ok: false, message: "Bài nói quá dài để phân tích một lần." };
  try {
    const s = await session();
    if (!s) return GUEST;
    const own = (p?: string | null) => (p && p.startsWith(`${s.user.id}/`) ? p : null);
    const prompt = d.promptSlug
      ? (await s.supabase.from("prompts").select("id").eq("slug", d.promptSlug).maybeSingle<{ id: string }>()).data
      : null;
    const { data, error } = await s.supabase
      .from("speaking_submissions")
      .insert({
        user_id: s.user.id,
        prompt_id: prompt?.id ?? null,
        mode: d.mode,
        title: d.title,
        transcript: (d.turns ? turnsText(d.turns.map((t) => ({ answer: t.heard ?? "" }))) : d.heard) || null,
        transcript_edited: answer,
        turns: d.turns?.map((t) => ({ ...t, audio: own(t.audio) })) ?? null,
        duration_s: d.durationS,
        speech: d.metrics,
        stt_provider: d.provider,
        audio_path: own(d.audio),
      })
      .select("id")
      .single<{ id: string }>();
    if (error || !data) return FAILED;
    if (d.logTime && d.durationS > 0) {
      const now = Date.now();
      await s.supabase.from("study_sessions").insert({
        user_id: s.user.id,
        activity: "speaking",
        started_at: new Date(now - d.durationS * 1000).toISOString(),
        ended_at: new Date(now).toISOString(),
      });
    }
    return { ok: true, id: data.id };
  } catch {
    return FAILED;
  }
}

const KIND = { mock: "a full mock test (Parts 1, 2 and 3)", examiner: "a conversation with an examiner" } as const;

async function load(s: Session, id: string): Promise<{ task: SpeakingTask; text: string; metrics: SpeechMetrics | null } | null> {
  const { data } = await s.supabase
    .from("speaking_submissions")
    .select("mode, title, transcript_edited, turns, speech, prompts(slug)")
    .eq("id", id)
    .eq("user_id", s.user.id)
    .maybeSingle();
  const row = data as unknown as {
    mode: "practice" | "mock" | "examiner";
    title: string | null;
    transcript_edited: string | null;
    turns: SpeakingTurn[] | null;
    speech: SpeechMetrics | null;
    prompts: { slug: string } | null;
  } | null;
  if (!row?.transcript_edited) return null;
  const prompt = row.prompts ? findPrompt(row.prompts.slug) : null;
  const task: SpeakingTask =
    row.mode !== "practice" && row.turns
      ? { level: "intermediate", kind: KIND[row.mode], question: row.turns.map((t) => `(Part ${t.part}) ${t.question}`).join("\n") }
      : {
          level: prompt?.level ?? "intermediate",
          kind: prompt ? `an answer to IELTS Speaking ${prompt.task.replace("part", "Part ")}` : "an IELTS Speaking answer",
          question: prompt ? `${prompt.text}${prompt.cueCard ? `\nYou should say: ${prompt.cueCard.join("; ")}` : ""}` : (row.title ?? ""),
        };
  return { task, text: row.transcript_edited, metrics: row.speech };
}

export type MarkResult = { ok: true; feedback: StudioFeedback; corrected: string; used: number; limit: number } | Fail;

/** Marks a saved answer. Can be called again later if the AI was unavailable. */
export async function markSavedSpeaking(id: string): Promise<MarkResult> {
  if (!z.uuid().safeParse(id).success) return BAD;
  try {
    const s = await session();
    if (!s) return GUEST;
    const row = await load(s, id);
    if (!row) return { ok: false, message: "Không tìm thấy bài nói này." };
    const run = await withQuota(s, "speaking", () => markSpeakingStudio(row.task, row.text, row.metrics));
    if (!run.ok) return run;
    const { feedback, corrected, model } = run.result;
    await s.supabase.rpc("save_speaking_result", { p_id: id, p_feedback: feedback, p_corrected: corrected, p_model: model });
    return { ok: true, feedback, corrected, used: run.used, limit: run.limit };
  } catch {
    return { ok: false, message: AI_ERROR_MESSAGE.unknown };
  }
}

export async function getModelAnswers(id: string): Promise<{ ok: true; answers: ModelAnswers } | Fail> {
  if (!z.uuid().safeParse(id).success) return BAD;
  try {
    const s = await session();
    if (!s) return GUEST;
    const row = await load(s, id);
    if (!row) return { ok: false, message: "Không tìm thấy bài nói này." };
    const run = await withQuota(s, "model_answers", () => writeModelAnswers(row.task, row.text));
    if (!run.ok) return run;
    await s.supabase.rpc("save_speaking_result", { p_id: id, p_model_answers: run.result.data });
    return { ok: true, answers: run.result.data };
  } catch {
    return { ok: false, message: AI_ERROR_MESSAGE.unknown };
  }
}

const turnInput = z.object({
  part: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  topic: z.string().min(1).max(200),
  history: z.array(z.object({ question: z.string().max(1500), answer: z.string().max(5000) })).max(20),
});

/** The examiner's next question, written by the AI from what has been said so far. */
export async function nextExaminerQuestion(raw: z.input<typeof turnInput>): Promise<{ ok: true; question: string } | Fail> {
  const parsed = turnInput.safeParse(raw);
  if (!parsed.success) return BAD;
  try {
    const s = await session();
    if (!s) return GUEST;
    const run = await withQuota(s, "examiner", () => askNextQuestion(parsed.data));
    return run.ok ? { ok: true, question: run.result.data.question } : run;
  } catch {
    return { ok: false, message: AI_ERROR_MESSAGE.unknown };
  }
}

/** Removes an answer together with its recordings. */
export async function deleteSpeaking(id: string): Promise<{ ok: true } | Fail> {
  if (!z.uuid().safeParse(id).success) return BAD;
  try {
    const s = await session();
    if (!s) return GUEST;
    const { data } = await s.supabase
      .from("speaking_submissions")
      .select("audio_path, turns")
      .eq("id", id)
      .eq("user_id", s.user.id)
      .maybeSingle<{ audio_path: string | null; turns: SpeakingTurn[] | null }>();
    const files = [data?.audio_path, ...(data?.turns ?? []).map((t) => t.audio)].filter((p): p is string => !!p);
    if (files.length) {
      const removed = await s.supabase.storage.from("speaking-audio").remove(files);
      if (removed.error) return { ok: false, message: "Chưa xoá được bản ghi âm nên bài nói vẫn được giữ. Bạn thử lại nhé." };
    }
    const { error } = await s.supabase.from("speaking_submissions").delete().eq("id", id).eq("user_id", s.user.id);
    return error ? { ok: false, message: "Chưa xoá được. Bạn thử lại nhé." } : { ok: true };
  } catch {
    return { ok: false, message: "Chưa xoá được. Bạn thử lại nhé." };
  }
}
