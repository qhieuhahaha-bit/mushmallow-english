"use client";

import { useEffect, useMemo, useState } from "react";

import { finishRecording } from "@/lib/exam-run";
import { speakLines, type SpokenLine } from "@/lib/speech";
import type { ExamLine, ExamQuestion, ExamSection, MockExam } from "@/types/exam";

const PITCH: Partial<Record<NonNullable<ExamLine["who"]>, number>> = { 男: 0.75, 女: 1.2 };

/** What is heard for one question. A shared passage is read before the first question about it. */
interface Recording {
  question: ExamQuestion;
  lines: SpokenLine[];
}

function recordingsOf(section: ExamSection): Recording[] {
  const spoken = (lines: ExamLine[]) =>
    lines.map(({ hanzi, who }) => ({ text: hanzi, pitch: (who && PITCH[who]) ?? 1 }));
  return section.parts
    .flatMap((part) => part.groups)
    .flatMap((group) =>
      group.questions.map((question, i) => ({
        question,
        lines: spoken([...(i === 0 ? (group.lines ?? []) : []), ...question.lines]),
      })),
    );
}

export type RecordingStatus = "waiting" | "playing" | "answering" | "finished";

/**
 * Plays the listening section like the real test: every recording in order, a set number of times,
 * with a pause to answer. It needs one click to start, because browsers block sound before that.
 */
export function useRecording(exam: MockExam, section: ExamSection, heard: number) {
  const recordings = useMemo(() => (section.id === "listening" ? recordingsOf(section) : []), [section]);
  const [started, setStarted] = useState(false);
  const [answering, setAnswering] = useState<number | null>(null);
  const recording = recordings[heard];

  useEffect(() => {
    if (!started || !recording) return;
    const { plays, gapSeconds, rate } = exam.audio;
    let pause: ReturnType<typeof setTimeout> | undefined;
    const lines = Array.from({ length: plays }, () => recording.lines).flat();
    const stop = speakLines(lines, rate, () => {
      setAnswering(heard);
      pause = setTimeout(() => finishRecording(exam, heard), gapSeconds * 1000);
    });
    return () => {
      stop();
      clearTimeout(pause);
    };
  }, [exam, heard, recording, started]);

  const status: RecordingStatus = !recording
    ? "finished"
    : !started
      ? "waiting"
      : answering === heard
        ? "answering"
        : "playing";
  return { status, question: recording?.question ?? null, start: () => setStarted(true) };
}
