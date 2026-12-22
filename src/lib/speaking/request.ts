import "server-only";

import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const AUDIO_EXTENSION: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/wav": "wav",
};
/** Hosting refuses request bodies above 4.5 MB; stay under it and say so ourselves. */
const MAX_BYTES = 4_400_000;

export const refuse = (message: string, status: number) => NextResponse.json({ ok: false, message }, { status });

/** The signed-in learner and the audio they posted, or the response that refuses it. */
export async function readAudio(request: Request) {
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!AUDIO_EXTENSION[type]) return { error: refuse("Định dạng ghi âm này chưa được hỗ trợ.", 415) };
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return { error: refuse("Bản ghi quá dài. Hãy ghi ngắn hơn nhé.", 413) };
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return { error: refuse("Bạn cần đăng nhập để dùng phần này.", 401) };
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength === 0) return { error: refuse("Bản ghi trống.", 400) };
  if (bytes.byteLength > MAX_BYTES) return { error: refuse("Bản ghi quá dài. Hãy ghi ngắn hơn nhé.", 413) };
  return { user, supabase, bytes, type };
}

/** Takes one of the day's speech-service calls; the database enforces the limit. */
export async function speechQuota(supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>) {
  const { data } = await supabase.rpc("use_ai_quota", { p_feature: "speech", p_limit: 80 });
  return (data as { allowed: boolean } | null)?.allowed === true;
}
