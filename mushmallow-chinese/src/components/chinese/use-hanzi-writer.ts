"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import HanziWriter from "hanzi-writer";

import { loadStrokes } from "@/lib/strokes";
import { isDark, subscribeDark } from "@/lib/theme";

/**
 * Draw a character into `box`. The writer is rebuilt when the character, size or theme changes.
 * With `hidden`, nothing shows until the learner writes it, for writing from memory.
 */
export function useHanziWriter(character: string, size: number, { hidden = false } = {}) {
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const [failed, setFailed] = useState(false);
  const dark = useSyncExternalStore(subscribeDark, isDark, () => false);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    // hanzi-writer needs real colour values, so read them again whenever the theme changes.
    const colours = getComputedStyle(document.documentElement);
    const colour = (name: string) => colours.getPropertyValue(name).trim();
    writer.current = HanziWriter.create(element, character, {
      width: size,
      height: size,
      padding: size * 0.08,
      showCharacter: !hidden,
      showOutline: !hidden,
      strokeColor: colour("--foreground"),
      outlineColor: colour("--border"),
      drawingColor: colour("--primary"),
      highlightColor: colour("--seal"),
      drawingWidth: size / 18,
      delayBetweenStrokes: 250,
      charDataLoader: (char, done, fail) => void loadStrokes(char).then(done, fail),
      onLoadCharDataError: () => setFailed(true),
    });
    return () => {
      writer.current?.cancelQuiz();
      writer.current = null;
      element.replaceChildren();
    };
  }, [character, size, dark, hidden]);

  return { box, writer, failed, dark };
}
