"use client";

import { useEffect, useState } from "react";
import { VolumeX, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SPEECH_PROBLEM_TEXT, type SpeechProblem } from "@/lib/speech";

export const SPEECH_PROBLEM_EVENT = "mushmallow:speech-problem";

export function reportSpeechProblem(problem: SpeechProblem) {
  window.dispatchEvent(new CustomEvent<SpeechProblem>(SPEECH_PROBLEM_EVENT, { detail: problem }));
}

/** One shared message for every listen button on the page. */
export function SpeechNotice() {
  const [problem, setProblem] = useState<SpeechProblem | null>(null);
  useEffect(() => {
    const on = (e: Event) => setProblem((e as CustomEvent<SpeechProblem>).detail);
    window.addEventListener(SPEECH_PROBLEM_EVENT, on);
    return () => window.removeEventListener(SPEECH_PROBLEM_EVENT, on);
  }, []);
  if (!problem) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-lg items-start gap-3 rounded-xl border border-blush bg-blush-soft p-3 text-sm shadow-lg md:bottom-6"
    >
      <VolumeX className="mt-0.5 size-5 shrink-0 text-blush-ink" aria-hidden />
      <p className="flex-1 leading-relaxed text-foreground">{SPEECH_PROBLEM_TEXT[problem]}</p>
      <Button variant="ghost" size="icon-sm" onClick={() => setProblem(null)} aria-label="Đóng thông báo">
        <X />
      </Button>
    </div>
  );
}
