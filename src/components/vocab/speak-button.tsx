"use client";

import { useSyncExternalStore } from "react";
import { Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type Accent = "en-GB" | "en-US";

const noopSubscribe = () => () => {};

/**
 * Reads a word aloud with the browser's built-in speech synthesis.
 * Free and works offline, but voice quality depends on the device.
 * The button is hidden when the browser has no speech synthesis.
 */
export function SpeakButton({ text, accent = "en-GB", label }: { text: string; accent?: Accent; label?: string }) {
  const supported = useSyncExternalStore(
    noopSubscribe,
    () => "speechSynthesis" in window,
    () => false,
  );

  if (!supported) return null;

  const speak = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = 0.9;
    const voice = synth.getVoices().find((v) => v.lang.replace("_", "-") === accent);
    if (voice) utterance.voice = voice;
    synth.speak(utterance);
  };

  const name = label ?? (accent === "en-GB" ? "Nghe giọng Anh-Anh" : "Nghe giọng Anh-Mỹ");
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" onClick={speak} aria-label={`${name}: ${text}`}>
          <Volume2 />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  );
}
