"use client";

import { useState } from "react";

import { recordActivity } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import { speak, useVoiceStatus } from "@/lib/speech";

/** Read Chinese aloud at the learner's chosen speed. Listening counts as studying today. */
export function useSpeak() {
  const { speechRate } = useSettings();
  const status = useVoiceStatus();
  const [playing, setPlaying] = useState(false);
  return {
    playing,
    supported: status !== "unsupported",
    play(text: string) {
      recordActivity();
      setPlaying(true);
      speak(text, speechRate, () => setPlaying(false));
    },
  };
}
