"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/exam";

/** Saved as the answer: the recording itself stays in memory, so it is gone once the page is reloaded. */
const SPOKEN = "đã nói";

/** Object URLs by question id. */
const recordings = new Map<string, string>();

export function Playback({ questionId }: { questionId: string }) {
  const url = recordings.get(questionId);
  return url ? (
    <audio controls src={url} aria-label="Bản ghi của bạn" className="w-full max-w-md" />
  ) : (
    <p className="text-muted-foreground">Không có bản ghi để nghe lại.</p>
  );
}

/** Speak against the clock, recorded when the learner allows the microphone. */
export function SpeakAnswer({
  questionId,
  seconds,
  answered,
  onChange,
}: {
  questionId: string;
  seconds: number;
  answered: boolean;
  onChange: (value: string) => void;
}) {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [left, setLeft] = useState(seconds * 1000);
  const [starting, setStarting] = useState(false);
  const [silent, setSilent] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const mounted = useRef(false);

  const release = () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
    recorder.current = null;
  };
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      release();
    };
  }, []);

  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => {
      const rest = deadline - Date.now();
      setLeft(rest);
      if (rest > 0) return;
      release();
      setDeadline(null);
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  async function start() {
    setStarting(true);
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
        const before = recordings.get(questionId);
        if (before) URL.revokeObjectURL(before);
        recordings.set(questionId, URL.createObjectURL(new Blob(chunks, { type: media.mimeType })));
      };
      media.start();
      recorder.current = media;
      setSilent(false);
    } catch {
      if (!mounted.current) return;
      setSilent(true);
    }
    setStarting(false);
    setLeft(seconds * 1000);
    setDeadline(Date.now() + seconds * 1000);
    onChange(SPOKEN);
  }

  function stop() {
    release();
    setDeadline(null);
  }

  return (
    <div className="grid justify-items-start gap-2">
      {deadline === null ? (
        <Button variant={answered ? "outline" : "default"} disabled={starting} onClick={() => void start()}>
          <Mic /> {answered ? "Nói lại" : "Bắt đầu nói"} ({formatClock(seconds * 1000)})
        </Button>
      ) : (
        <Button onClick={stop}>
          <Square /> Nói xong <span className="tabular-nums">({formatClock(left)})</span>
        </Button>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {deadline !== null
          ? silent
            ? "Không dùng được micro nên không ghi âm. Bạn cứ nói, đồng hồ vẫn chạy."
            : "Đang ghi âm."
          : answered
            ? "Đã trả lời. Nộp bài xong bạn nghe lại và tự chấm."
            : "Bản ghi chỉ nằm trên máy bạn, tải lại trang là mất."}
      </p>
    </div>
  );
}
