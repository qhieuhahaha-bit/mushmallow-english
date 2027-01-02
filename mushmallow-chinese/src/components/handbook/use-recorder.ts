"use client";

import { useEffect, useRef, useState } from "react";

/** idle → starting → recording → done; "blocked" when the microphone cannot be used. */
type Status = "idle" | "starting" | "recording" | "done" | "blocked";

/** One recording at a time. It stays in memory and is dropped when the component goes away. */
export function useRecorder() {
  const [status, setStatus] = useState<Status>("idle");
  const [url, setUrl] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const current = useRef<string | null>(null);
  const mounted = useRef(false);

  const keep = (next: string | null) => {
    if (current.current) URL.revokeObjectURL(current.current);
    current.current = next;
    setUrl(next);
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
      if (current.current) URL.revokeObjectURL(current.current);
    };
  }, []);

  async function start() {
    keep(null);
    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const stopTracks = () => stream.getTracks().forEach((track) => track.stop());
      // The learner may have moved on while the browser was asking.
      if (!mounted.current) return stopTracks();
      const chunks: Blob[] = [];
      const media = new MediaRecorder(stream);
      media.ondataavailable = (event) => chunks.push(event.data);
      media.onstop = () => {
        stopTracks();
        if (!mounted.current) return;
        keep(URL.createObjectURL(new Blob(chunks, { type: media.mimeType })));
        setStatus("done");
      };
      media.start();
      recorder.current = media;
      setStatus("recording");
    } catch {
      if (mounted.current) setStatus("blocked");
    }
  }

  const stop = () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  return { status, url, start, stop };
}
