import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { assessPronunciation, SPEECH_ERROR_MESSAGE, speechConfigured, SpeechError } from "@/lib/speaking/azure";
import { readAudio, refuse, speechQuota } from "@/lib/speaking/request";

/** POST ?id=<submission> with a short 16 kHz WAV: scores the sound and stores the result with the answer. */
export async function POST(request: NextRequest) {
  const id = z.uuid().safeParse(request.nextUrl.searchParams.get("id"));
  if (!id.success) return refuse("Không tìm thấy bài nói này.", 400);
  const input = await readAudio(request);
  if ("error" in input) return input.error;
  if (input.type !== "audio/wav") return refuse(SPEECH_ERROR_MESSAGE.unsupported, 415);
  if (!speechConfigured()) return refuse(SPEECH_ERROR_MESSAGE.not_configured, 503);
  if (!(await speechQuota(input.supabase))) return refuse("Bạn đã dùng hết lượt phân tích âm thanh hôm nay.", 429);
  try {
    const result = await assessPronunciation(input.bytes);
    await input.supabase.rpc("save_speaking_result", { p_id: id.data, p_pronunciation: result });
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    await input.supabase.rpc("refund_ai_quota", { p_feature: "speech" });
    return refuse(SPEECH_ERROR_MESSAGE[e instanceof SpeechError ? e.code : "unknown"], 502);
  }
}
