import { useSyncExternalStore } from "react";

import type { SpeechRate } from "@/types/progress";

/**
 * loading: the browser has not listed its voices yet
 * missing: speech works, but no Mandarin voice is installed on this device
 */
export type VoiceStatus = "loading" | "ready" | "missing" | "unsupported";

const VOICE_TIMEOUT_MS = 3000;

let status: VoiceStatus = "loading";
let voice: SpeechSynthesisVoice | null = null;
let started = false;
// Chrome can garbage-collect an utterance mid-sentence, which cuts the audio, so keep a reference.
let current: SpeechSynthesisUtterance | null = null;
const listeners = new Set<() => void>();

/** Prefer a mainland Mandarin voice. Cantonese (zh-HK, yue) reads the same characters differently, so never use it. */
export function pickMandarinVoice<V extends Pick<SpeechSynthesisVoice, "lang" | "localService">>(
  voices: readonly V[],
): V | null {
  const tag = (v: V) => v.lang.replace("_", "-").toLowerCase();
  const mainland = voices.filter((v) => tag(v) === "zh-cn" || tag(v).startsWith("cmn"));
  const pool = mainland.length > 0 ? mainland : voices.filter((v) => tag(v) === "zh" || tag(v) === "zh-tw");
  return pool.find((v) => v.localService) ?? pool[0] ?? null;
}

function update(next: VoiceStatus) {
  if (next === status) return;
  status = next;
  listeners.forEach((listener) => listener());
}

function start() {
  if (started) return;
  started = true;
  if (!("speechSynthesis" in window)) return update("unsupported");
  const refresh = () => {
    voice = pickMandarinVoice(speechSynthesis.getVoices());
    if (voice) update("ready");
    else if (speechSynthesis.getVoices().length > 0) update("missing");
  };
  speechSynthesis.addEventListener?.("voiceschanged", refresh);
  refresh();
  setTimeout(() => {
    if (status === "loading") {
      refresh();
      if (!voice) update("missing");
    }
  }, VOICE_TIMEOUT_MS);
}

export function useVoiceStatus(): VoiceStatus {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      start();
      return () => listeners.delete(listener);
    },
    () => status,
    () => "loading",
  );
}

/** Read Chinese text aloud, replacing anything still being read. */
export function speak(text: string, rate: SpeechRate, onEnd?: () => void) {
  if (!("speechSynthesis" in window)) return onEnd?.();
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  if (voice) utterance.voice = voice;
  utterance.rate = rate;
  utterance.onend = utterance.onerror = () => {
    if (current === utterance) current = null;
    onEnd?.();
  };
  current = utterance;
  speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}
