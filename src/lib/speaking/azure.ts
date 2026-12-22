import "server-only";

import type { PronunciationResult } from "@/lib/ai/speaking-schema";

/**
 * Azure AI Speech: transcription with word timings, and pronunciation scores
 * from the audio itself. Optional: without AZURE_SPEECH_KEY and
 * AZURE_SPEECH_REGION the studio falls back to the browser's own recogniser
 * and says that pronunciation has not been assessed.
 */
export class SpeechError extends Error {
  constructor(public code: "not_configured" | "auth" | "quota" | "unsupported" | "no_speech" | "timeout" | "unknown") {
    super(code);
  }
}

export const SPEECH_ERROR_MESSAGE: Record<SpeechError["code"], string> = {
  not_configured: "Dịch vụ nhận dạng giọng nói chưa được bật trên máy chủ này.",
  auth: "Máy chủ chưa đăng nhập được vào dịch vụ giọng nói. Vui lòng báo quản trị viên.",
  quota: "Dịch vụ giọng nói đang hết lượt. Bạn thử lại sau, hoặc tự gõ lại câu trả lời.",
  unsupported: "Dịch vụ giọng nói không đọc được định dạng ghi âm này. Bạn có thể tự gõ lại câu trả lời.",
  no_speech: "Không nghe thấy tiếng nói trong bản ghi. Bạn kiểm tra micro rồi ghi lại nhé.",
  timeout: "Nhận dạng giọng nói quá lâu. Bạn thử lại, hoặc tự gõ lại câu trả lời.",
  unknown: "Chưa nhận dạng được giọng nói lúc này. Bạn thử lại, hoặc tự gõ lại câu trả lời.",
};

function config() {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  return key && region && /^[a-z0-9]+$/.test(region) ? { key, region } : null;
}
export const speechConfigured = () => config() !== null;

async function post(url: string, init: RequestInit & { headers: Record<string, string> }): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, method: "POST", signal: AbortSignal.timeout(50_000) });
  } catch (e) {
    throw new SpeechError(e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") ? "timeout" : "unknown");
  }
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new SpeechError("auth");
    if (res.status === 429) throw new SpeechError("quota");
    if (res.status === 400 || res.status === 415 || res.status === 422) throw new SpeechError("unsupported");
    throw new SpeechError("unknown");
  }
  return res.json().catch(() => {
    throw new SpeechError("unknown");
  });
}

export interface TimedWord {
  text: string;
  startMs: number;
  endMs: number;
}
export interface Transcription {
  text: string;
  seconds: number;
  words: TimedWord[];
}

/** Fast transcription (API version 2025-10-15). Profanity is not masked, so the learner's words stay as they are. */
export async function transcribe(audio: Blob, filename: string): Promise<Transcription> {
  const c = config();
  if (!c) throw new SpeechError("not_configured");
  const form = new FormData();
  form.set("audio", audio, filename);
  form.set("definition", JSON.stringify({ locales: ["en-GB"], profanityFilterMode: "None" }));
  const json = (await post(`https://${c.region}.api.cognitive.microsoft.com/speechtotext/transcriptions:transcribe?api-version=2025-10-15`, {
    headers: { "Ocp-Apim-Subscription-Key": c.key },
    body: form,
  })) as {
    durationMilliseconds?: number;
    combinedPhrases?: { text: string }[];
    phrases?: { words?: { text: string; offsetMilliseconds: number; durationMilliseconds: number }[] }[];
  };
  const text = (json.combinedPhrases ?? []).map((p) => p.text).join(" ").trim();
  if (!text) throw new SpeechError("no_speech");
  return {
    text,
    seconds: Math.round((json.durationMilliseconds ?? 0) / 1000),
    words: (json.phrases ?? []).flatMap((p) =>
      (p.words ?? []).map((w) => ({ text: w.text, startMs: w.offsetMilliseconds, endMs: w.offsetMilliseconds + w.durationMilliseconds })),
    ),
  };
}

/** The assessment endpoint takes short clips, so the browser sends at most this much, as 16 kHz mono WAV. */
export const PRONUNCIATION_MAX_S = 30;

type AssessedWord = {
  Word: string;
  AccuracyScore?: number;
  ErrorType?: string;
  PronunciationAssessment?: { AccuracyScore?: number; ErrorType?: string };
  Phonemes?: { Phoneme: string; AccuracyScore?: number; PronunciationAssessment?: { AccuracyScore?: number } }[];
};

/** Unscripted pronunciation assessment: scores come from the sound, not from the text. Prosody is scored for en-US only. */
export async function assessPronunciation(wav: ArrayBuffer): Promise<PronunciationResult> {
  const c = config();
  if (!c) throw new SpeechError("not_configured");
  // An empty reference text means free speech rather than reading aloud.
  const params = { ReferenceText: "", GradingSystem: "HundredMark", Granularity: "Phoneme", Dimension: "Comprehensive", EnableProsodyAssessment: "True" };
  const json = (await post(
    `https://${c.region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed&profanity=raw`,
    {
      headers: {
        "Ocp-Apim-Subscription-Key": c.key,
        "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
        Accept: "application/json",
        "Pronunciation-Assessment": Buffer.from(JSON.stringify(params)).toString("base64"),
      },
      body: wav,
    },
  )) as { RecognitionStatus?: string; Duration?: number; NBest?: Record<string, unknown>[] };
  const best = json.NBest?.[0];
  if (json.RecognitionStatus !== "Success" || !best) throw new SpeechError("no_speech");
  // Scores sit on the result itself or in a nested object, depending on the API version.
  const scores = { ...best, ...((best.PronunciationAssessment as object | undefined) ?? {}) } as Record<string, unknown>;
  const num = (k: string) => (typeof scores[k] === "number" ? Math.round(scores[k] as number) : null);
  const overall = num("PronScore");
  const accuracy = num("AccuracyScore");
  const fluency = num("FluencyScore");
  if (overall === null || accuracy === null || fluency === null) throw new SpeechError("unknown");
  const words = ((best.Words as AssessedWord[] | undefined) ?? []).map((w) => ({
    word: w.Word,
    accuracy: Math.round(w.AccuracyScore ?? w.PronunciationAssessment?.AccuracyScore ?? 100),
    error: w.ErrorType ?? w.PronunciationAssessment?.ErrorType ?? "None",
    sounds: (w.Phonemes ?? [])
      .filter((p) => (p.AccuracyScore ?? p.PronunciationAssessment?.AccuracyScore ?? 100) < 60)
      .map((p) => p.Phoneme),
  }));
  return {
    provider: "azure",
    seconds: Math.round((json.Duration ?? 0) / 1e7),
    overall,
    accuracy,
    fluency,
    prosody: num("ProsodyScore"),
    weakWords: words
      .filter((w) => w.accuracy < 70)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 10),
  };
}
