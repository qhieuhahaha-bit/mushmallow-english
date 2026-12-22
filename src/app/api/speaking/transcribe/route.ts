import { NextResponse } from "next/server";

import { SPEECH_ERROR_MESSAGE, speechConfigured, SpeechError, transcribe } from "@/lib/speaking/azure";
import { AUDIO_EXTENSION, readAudio, refuse, speechQuota } from "@/lib/speaking/request";

/** POST a recording, get back what was said, with the time of every word. */
export async function POST(request: Request) {
  const input = await readAudio(request);
  if ("error" in input) return input.error;
  if (!speechConfigured()) return refuse(SPEECH_ERROR_MESSAGE.not_configured, 503);
  if (!(await speechQuota(input.supabase))) return refuse("Bạn đã dùng hết lượt nhận dạng giọng nói hôm nay. Bạn có thể tự gõ lại câu trả lời.", 429);
  try {
    const result = await transcribe(new Blob([input.bytes], { type: input.type }), `answer.${AUDIO_EXTENSION[input.type]}`);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    await input.supabase.rpc("refund_ai_quota", { p_feature: "speech" });
    return refuse(SPEECH_ERROR_MESSAGE[e instanceof SpeechError ? e.code : "unknown"], 502);
  }
}
