"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { countWords, speechMetrics } from "@/lib/speaking/core";
import { canRecord, micProblem, postAudio, recognitionCtor, recordingType, toWav, type MicProblem, type RecognitionLike } from "@/lib/speaking/capture";
import type { SpeechMetrics } from "@/lib/ai/speaking-schema";

import type { CaptureMethod } from "./use-capabilities";

export interface Capture {
  blob: Blob | null;
  url: string | null;
  seconds: number;
  /** What the recogniser heard, untouched; empty when nothing was recognised. */
  heard: string;
  metrics: SpeechMetrics | null;
  provider: "azure" | "browser" | "typed";
  /** Why there is no transcript, when there should be one. */
  problem: string | null;
}

export type CaptureState = "idle" | "starting" | "recording" | "paused" | "processing" | "done";

/** Longest single answer; recording stops by itself after this. */
export const MAX_SECONDS = 300;

/** Records one spoken answer and turns it into text. One microphone session at a time. */
export function useAnswerCapture(method: CaptureMethod) {
  const [state, setState] = useState<CaptureState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [live, setLive] = useState("");
  const [error, setError] = useState<MicProblem | null>(null);
  const [capture, setCapture] = useState<Capture | null>(null);

  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const recognition = useRef<RecognitionLike | null>(null);
  const listening = useRef(false);
  const heard = useRef({ done: "", now: "" });
  const clock = useRef({ total: 0, since: 0 });
  const url = useRef<string | null>(null);
  const run = useRef(0); // a newer start makes older callbacks stale

  const release = useCallback(() => {
    listening.current = false;
    recognition.current?.stop();
    recognition.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, []);

  useEffect(
    () => () => {
      run.current++;
      if (recorder.current?.state !== "inactive") recorder.current?.stop();
      release();
      if (url.current) URL.revokeObjectURL(url.current);
    },
    [release],
  );

  const elapsed = () => clock.current.total + (clock.current.since ? (Date.now() - clock.current.since) / 1000 : 0);

  const listen = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-GB";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let done = "";
      let now = "";
      for (let i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) done += `${e.results[i][0].transcript} `;
        else now += e.results[i][0].transcript;
      }
      heard.current.now = `${done}${now}`;
      setLive(`${heard.current.done}${heard.current.now}`);
    };
    // Recognition stops by itself after a silence; keep what it heard and listen again.
    r.onend = () => {
      if (heard.current.now.trim()) heard.current.done += `${heard.current.now.trim()} `;
      heard.current.now = "";
      if (listening.current && recognition.current === r) {
        try {
          r.start();
        } catch {
          listening.current = false;
        }
      }
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      listening.current = false;
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") setError(micProblem(e.error));
    };
    recognition.current = r;
    listening.current = true;
    r.start();
  }, []);

  const start = useCallback(async () => {
    const mine = ++run.current;
    setError(null);
    setCapture(null);
    setLive("");
    setSeconds(0);
    heard.current = { done: "", now: "" };
    clock.current = { total: 0, since: 0 };
    chunks.current = [];
    setState("starting");
    try {
      if (method !== "dictate") {
        if (!canRecord()) throw new Error("unsupported");
        const media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        if (mine !== run.current) return media.getTracks().forEach((t) => t.stop());
        stream.current = media;
        const rec = new MediaRecorder(media, { mimeType: recordingType(), audioBitsPerSecond: 32_000 });
        rec.ondataavailable = (e) => {
          if (e.data.size) chunks.current.push(e.data);
        };
        recorder.current = rec;
        rec.start(1000);
      }
      if (method === "live" || method === "dictate") listen();
      clock.current.since = Date.now();
      setState("recording");
    } catch (e) {
      release();
      setError(micProblem(e instanceof Error && e.message === "unsupported" ? "unsupported" : e));
      setState("idle");
    }
  }, [method, listen, release]);

  const pause = useCallback(() => {
    clock.current = { total: elapsed(), since: 0 };
    if (recorder.current?.state === "recording") recorder.current.pause();
    listening.current = false;
    recognition.current?.stop();
    setState("paused");
  }, []);

  const resume = useCallback(() => {
    if (recorder.current?.state === "paused") recorder.current.resume();
    if (method === "live" || method === "dictate") listen();
    clock.current.since = Date.now();
    setState("recording");
  }, [method, listen]);

  /** Ends the answer and resolves with the recording and its transcript. */
  const stop = useCallback(async (): Promise<Capture | null> => {
    const mine = run.current;
    const total = Math.round(elapsed());
    clock.current = { total, since: 0 };
    setSeconds(total);
    setState("processing");

    let blob: Blob | null = null;
    const rec = recorder.current;
    if (rec && rec.state !== "inactive") {
      await new Promise<void>((resolve) => {
        rec.onstop = () => resolve();
        rec.stop();
      });
      if (chunks.current.length) blob = new Blob(chunks.current, { type: (rec.mimeType || "audio/webm").split(";")[0] });
    }
    recorder.current = null;
    const usedBrowser = method === "live" || method === "dictate";
    release();
    if (usedBrowser) await new Promise((r) => setTimeout(r, 600)); // the last words arrive after stop()
    if (mine !== run.current) return null;

    if (url.current) URL.revokeObjectURL(url.current);
    url.current = blob ? URL.createObjectURL(blob) : null;
    let result: Capture = { blob, url: url.current, seconds: total, heard: "", metrics: null, provider: "typed", problem: null };

    if (method === "server" && blob) {
      type Reply = { text: string; seconds: number; words: { startMs: number; endMs: number }[] };
      // A WAV longer than this would be too big to send; the MP4 goes as it is then.
      const audio = blob.type === "audio/mp4" && total <= 130 ? await toWav(blob, 130).catch(() => blob!) : blob;
      const res = await postAudio<Reply>("/api/speaking/transcribe", audio);
      if (res.ok) {
        result = { ...result, heard: res.text, provider: "azure", metrics: speechMetrics(res.text, res.seconds || total, res.words) };
      } else result.problem = res.message;
    } else if (usedBrowser) {
      const text = `${heard.current.done}${heard.current.now}`.replace(/\s+/g, " ").trim();
      if (text) result = { ...result, heard: text, provider: "browser", metrics: speechMetrics(text, total) };
      else result.problem = "Trình duyệt chưa nhận ra lời nói. Bạn nói lại gần micro hơn, hoặc gõ câu trả lời vào ô bên dưới.";
    }
    if (mine !== run.current) return null;
    setCapture(result);
    setState("done");
    return result;
  }, [method, release]);

  const reset = useCallback(() => {
    run.current++;
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    recorder.current = null;
    release();
    setCapture(null);
    setLive("");
    setSeconds(0);
    setError(null);
    setState("idle");
  }, [release]);

  useEffect(() => {
    if (state !== "recording") return;
    const t = setInterval(() => {
      const s = Math.floor(elapsed());
      setSeconds(s);
      if (s >= MAX_SECONDS) void stop();
    }, 250);
    return () => clearInterval(t);
  }, [state, stop]);

  return { state, seconds, live, error, capture, start, pause, resume, stop, reset };
}

export type AnswerCapture = ReturnType<typeof useAnswerCapture>;

/** Metrics that still match after the learner edited the transcript. */
export function metricsFor(text: string, capture: Capture | null): SpeechMetrics | null {
  if (!capture || capture.seconds < 1 || countWords(text) === 0) return null;
  return capture.metrics ?? speechMetrics(text, capture.seconds);
}

export const clockText = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
