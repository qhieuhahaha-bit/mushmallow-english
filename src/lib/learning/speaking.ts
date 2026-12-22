import "server-only";

import { cache } from "react";

import type { SpeakingFeedback } from "@/lib/ai/feedback-schema";
import type { ModelAnswers, PronunciationResult, SpeakingTurn, SpeechMetrics, StudioFeedback } from "@/lib/ai/speaking-schema";
import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface SpeakingRecord {
  id: string;
  at: string;
  mode: "practice" | "mock" | "examiner";
  title: string;
  promptSlug: string | null;
  text: string;
  overall: number | null;
  /** Answers marked before the studio existed keep their older feedback. */
  feedback: StudioFeedback | SpeakingFeedback | null;
  durationS: number | null;
}

type Row = {
  id: string;
  created_at: string;
  mode: SpeakingRecord["mode"];
  title: string | null;
  transcript: string | null;
  transcript_edited: string | null;
  feedback: SpeakingRecord["feedback"];
  duration_s: number | null;
  prompts: { slug: string } | null;
};

const read = (r: Row): SpeakingRecord => ({
  id: r.id,
  at: r.created_at,
  mode: r.mode,
  title: r.title ?? "Bài nói",
  promptSlug: r.prompts?.slug ?? null,
  text: r.transcript_edited ?? r.transcript ?? "",
  overall: r.feedback?.overall ?? null,
  feedback: r.feedback,
  durationS: r.duration_s,
});

/** The learner's answers, newest first; null for guests. */
export const getSpeakingHistory = cache(async (): Promise<SpeakingRecord[] | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const { data } = await supabase
    .from("speaking_submissions")
    .select("id, created_at, mode, title, transcript, transcript_edited, feedback, duration_s, prompts(slug)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  return ((data ?? []) as unknown as Row[]).map(read);
});

export interface SpeakingDetail extends SpeakingRecord {
  /** Exactly what speech recognition returned; null when the answer was typed. */
  heard: string | null;
  corrected: string | null;
  turns: (SpeakingTurn & { audioUrl: string | null })[];
  metrics: SpeechMetrics | null;
  pronunciation: PronunciationResult | null;
  modelAnswers: ModelAnswers | null;
  provider: string | null;
  audioUrl: string | null;
}

export async function getSpeakingDetail(id: string): Promise<SpeakingDetail | null> {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const { data } = await supabase
    .from("speaking_submissions")
    .select(
      "id, created_at, mode, title, transcript, transcript_edited, feedback, duration_s, corrected_transcript, turns, speech, pronunciation, model_answers, stt_provider, audio_path, prompts(slug)",
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as Row & {
    corrected_transcript: string | null;
    turns: SpeakingTurn[] | null;
    speech: SpeechMetrics | null;
    pronunciation: PronunciationResult | null;
    model_answers: ModelAnswers | null;
    stt_provider: string | null;
    audio_path: string | null;
  };
  // Recordings are private: each view gets links that stop working after an hour.
  const paths = [row.audio_path, ...(row.turns ?? []).map((t) => t.audio)].filter((p): p is string => !!p);
  const signed = paths.length ? await supabase.storage.from("speaking-audio").createSignedUrls(paths, 3600) : null;
  const url = new Map((signed?.data ?? []).flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));
  return {
    ...read(row),
    heard: row.transcript,
    corrected: row.corrected_transcript,
    turns: (row.turns ?? []).map((t) => ({ ...t, audioUrl: (t.audio && url.get(t.audio)) || null })),
    metrics: row.speech,
    pronunciation: row.pronunciation,
    modelAnswers: row.model_answers,
    provider: row.stt_provider,
    audioUrl: (row.audio_path && url.get(row.audio_path)) || null,
  };
}
