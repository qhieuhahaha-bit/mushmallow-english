"use client";

import { useCallback, useState } from "react";

import type { PronunciationResult, StudioFeedback } from "@/lib/ai/speaking-schema";
import { markSavedSpeaking, saveSpeaking, type SaveSpeakingInput } from "@/lib/learning/speaking-actions";
import { postAudio, toWav } from "@/lib/speaking/capture";

import type { Capabilities } from "./use-capabilities";

type Phase = "idle" | "uploading" | "saving" | "marking" | "saved" | "marked";
export const PHASE_LABEL: Record<Phase, string> = {
  idle: "",
  uploading: "Đang lưu bản ghi âm…",
  saving: "Đang lưu bài nói…",
  marking: "AI đang phân tích, khoảng nửa phút…",
  saved: "Đã lưu",
  marked: "Đã phân tích",
};

interface Input {
  data: Omit<SaveSpeakingInput, "audio" | "turns"> & { turns?: (NonNullable<SaveSpeakingInput["turns"]>[number] & { blob?: Blob | null })[] };
  blob: Blob | null;
  keepAudio: boolean;
}

/**
 * Saves the answer first, then asks for the marking, then (with the speech
 * service) for pronunciation. Each step can fail without losing the ones before.
 */
export function useSubmission(caps: Capabilities | null) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [id, setId] = useState<string | null>(null);
  const [marked, setMarked] = useState<{ feedback: StudioFeedback; corrected: string; used: number; limit: number } | null>(null);
  const [error, setError] = useState<{ message: string; needLogin?: boolean } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pronunciation, setPronunciation] = useState<PronunciationResult | null>(null);
  const [pronunciationNote, setPronunciationNote] = useState<string | undefined>();

  const mark = useCallback(async (saved: string): Promise<boolean> => {
    setPhase("marking");
    setError(null);
    const res = await markSavedSpeaking(saved).catch(() => ({ ok: false as const, message: "Mất kết nối khi phân tích." }));
    if (!res.ok) {
      setPhase("saved");
      setError({ message: `${res.message} Bài nói đã được lưu trong lịch sử.` });
      return false;
    }
    setMarked(res);
    setPhase("marked");
    return true;
  }, []);

  const submit = useCallback(
    async ({ data, blob, keepAudio }: Input): Promise<boolean> => {
      setError(null);
      setNotice(null);
      let lost = false;
      const store = async (b?: Blob | null) => {
        if (!b || !keepAudio) return null;
        const res = await postAudio<{ path: string }>("/api/speaking/recordings", b);
        if (!res.ok) lost = true;
        return res.ok ? res.path : null;
      };
      setPhase("uploading");
      const audio = await store(blob);
      const turns = data.turns ? await Promise.all(data.turns.map(async ({ blob: b, ...t }) => ({ ...t, audio: await store(b) }))) : undefined;
      if (lost) setNotice("Chưa lưu được bản ghi âm; văn bản bài nói vẫn được lưu.");

      setPhase("saving");
      const saved = await saveSpeaking({ ...data, turns, audio }).catch(() => ({ ok: false as const, message: "Mất kết nối. Bài nói vẫn còn trên trang, bạn thử lại nhé.", needLogin: false }));
      if (!saved.ok) {
        setPhase("idle");
        setError(saved);
        return false;
      }
      setId(saved.id);

      const sample = blob ?? data.turns?.map((t) => t.blob).sort((a, b) => (b?.size ?? 0) - (a?.size ?? 0))[0];
      if (caps?.stt && sample) {
        setPronunciationNote("Đang phân tích âm thanh…");
        void toWav(sample, 30)
          .then((wav) => postAudio<{ result: PronunciationResult }>(`/api/speaking/pronunciation?id=${saved.id}`, wav))
          .then((res) => (res.ok ? setPronunciation(res.result) : setPronunciationNote(`Chưa phân tích được phát âm. ${res.message}`)))
          .catch(() => setPronunciationNote("Chưa phân tích được phát âm từ bản ghi này."));
      }
      if (!caps?.ai) {
        setPhase("saved");
        return true;
      }
      await mark(saved.id);
      return true;
    },
    [caps, mark],
  );

  const reset = useCallback(() => {
    setPhase("idle");
    setId(null);
    setMarked(null);
    setError(null);
    setNotice(null);
    setPronunciation(null);
    setPronunciationNote(undefined);
  }, []);

  const busy = phase === "uploading" || phase === "saving" || phase === "marking";
  return { phase, busy, id, marked, error, notice, pronunciation, pronunciationNote, submit, mark, reset };
}
