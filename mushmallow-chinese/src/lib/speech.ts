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
  giveWay?.();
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

export interface SpokenLine {
  text: string;
  /** Tells speakers apart when the device has a single Mandarin voice. */
  pitch: number;
}

/** Stops the reading that gives way when something else is played. */
let giveWay: (() => void) | undefined;

/**
 * Read lines one after another. Returns a function that stops the reading without calling `onEnd`.
 * With `onInterrupt`, the reading also stops, and says so, as soon as anything else is played.
 */
export function speakLines(
  lines: readonly SpokenLine[],
  rate: number,
  onEnd: () => void,
  onInterrupt?: () => void,
): () => void {
  giveWay?.();
  // Chrome cuts utterances off after about 15 seconds, so read sentence by sentence.
  const queue = lines.flatMap(({ text, pitch }) =>
    (text.match(/[^。！？]+[。！？”]*/g) ?? []).map((sentence, i, all) => ({
      sentence,
      pitch,
      pause: i === all.length - 1 ? 600 : 200,
    })),
  );
  let active = true;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const read = (index: number) => {
    if (!active) return;
    const item = queue[index];
    if (!item) {
      stop();
      return onEnd();
    }
    const utterance = new SpeechSynthesisUtterance(item.sentence);
    utterance.lang = "zh-CN";
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    utterance.pitch = item.pitch;
    let done = false;
    const next = () => {
      if (done || !active) return;
      done = true;
      clearTimeout(timer);
      timer = setTimeout(() => read(index + 1), item.pause);
    };
    utterance.onend = utterance.onerror = next;
    // Some browsers never report the end; do not let that stop the exam.
    timer = setTimeout(next, 5000 + (item.sentence.length * 600) / rate);
    current = utterance;
    speechSynthesis.speak(utterance);
  };

  const interrupt = () => {
    stop();
    onInterrupt?.();
  };
  const stop = () => {
    active = false;
    clearTimeout(timer);
    if (giveWay === interrupt) giveWay = undefined;
    speechSynthesis.cancel();
  };

  speechSynthesis.cancel();
  if (onInterrupt) giveWay = interrupt;
  read(0);
  return stop;
}
