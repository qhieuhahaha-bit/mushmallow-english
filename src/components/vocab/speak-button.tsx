"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Volume2 } from "lucide-react";

import { reportSpeechProblem } from "@/components/audio/speech-notice";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { primeVoices, speak, speechSupported, type Accent } from "@/lib/speech";
import { cn } from "@/lib/utils";

const noopSubscribe = () => () => {};

/** True after hydration in browsers with speech synthesis. */
export function useSpeechSupported() {
  const supported = useSyncExternalStore(noopSubscribe, speechSupported, () => false);
  useEffect(() => {
    if (supported) primeVoices();
  }, [supported]);
  return supported;
}

/** Plays `text`; tracks whether it is playing for a visual cue. */
export function useSpeak() {
  const [playing, setPlaying] = useState(false);
  const play = (text: string, accent: Accent = "en-GB", rate?: number) =>
    speak(text, {
      accent,
      rate,
      onStart: () => setPlaying(true),
      onEnd: () => setPlaying(false),
      onProblem: reportSpeechProblem,
    });
  return { playing, play };
}

/**
 * Reads a word or sentence aloud with the device's own voice (free, offline).
 * The button is hidden when the browser cannot speak at all.
 */
export function SpeakButton({
  text,
  accent = "en-GB",
  label,
  className,
}: {
  text: string;
  accent?: Accent;
  label?: string;
  className?: string;
}) {
  const supported = useSpeechSupported();
  const { playing, play } = useSpeak();
  if (!supported) return null;

  const name = label ?? (accent === "en-GB" ? "Nghe giọng Anh-Anh" : "Nghe giọng Anh-Mỹ");
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => play(text, accent)}
          aria-label={`${name}: ${text}`}
          className={cn(playing && "bg-sky-soft text-sky-ink", className)}
        >
          <Volume2 className={cn(playing && "animate-pulse")} />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  );
}
