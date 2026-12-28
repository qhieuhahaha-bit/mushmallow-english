"use client";

import { useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { recordActivity } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import { speakLines, useVoiceStatus } from "@/lib/speech";

const PITCHES = [1, 1.25, 0.8, 1.1];
const PITCH_OF: Record<string, number> = { Nam: 0.8, Nữ: 1.25, 男: 0.8, 女: 1.25, 问: 1 };

/** Reads a story or a dialogue aloud, with a pitch for each speaker. */
export function ListenButton({ lines, label }: { lines: { text: string; speaker?: string }[]; label: string }) {
  const { speechRate } = useSettings();
  const status = useVoiceStatus();
  const [playing, setPlaying] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  function toggle() {
    stop.current?.();
    stop.current = null;
    if (playing) return setPlaying(false);
    recordActivity();
    const speakers = [...new Set(lines.map((line) => line.speaker))];
    setPlaying(true);
    stop.current = speakLines(
      lines.map(({ text, speaker }) => ({
        text,
        pitch: PITCH_OF[speaker ?? ""] ?? PITCHES[speakers.indexOf(speaker) % PITCHES.length]!,
      })),
      speechRate,
      () => setPlaying(false),
      () => setPlaying(false),
    );
  }

  return (
    <Button variant="outline" disabled={status === "unsupported"} onClick={toggle}>
      {playing ? <Square /> : <Volume2 />} {playing ? "Dừng nghe" : label}
    </Button>
  );
}
