"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import HanziWriter from "hanzi-writer";
import { Play } from "lucide-react";

import { GridLines } from "@/components/chinese/grid-lines";
import { Button } from "@/components/ui/button";
import { loadStrokes } from "@/lib/strokes";
import { isDark, subscribeDark } from "@/lib/theme";

/** A character drawn stroke by stroke on the practice grid. */
export function StrokeAnimation({ character, size = 128 }: { character: string; size?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const [failed, setFailed] = useState(false);
  const dark = useSyncExternalStore(subscribeDark, isDark, () => false);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    // hanzi-writer needs real colour values, so read them again whenever the theme changes.
    const colours = getComputedStyle(document.documentElement);
    writer.current = HanziWriter.create(element, character, {
      width: size,
      height: size,
      padding: size * 0.08,
      strokeColor: colours.getPropertyValue("--foreground").trim(),
      outlineColor: colours.getPropertyValue("--border").trim(),
      delayBetweenStrokes: 250,
      charDataLoader: (char, done, fail) => void loadStrokes(char).then(done, fail),
      onLoadCharDataError: () => setFailed(true),
    });
    return () => {
      writer.current = null;
      element.replaceChildren();
    };
  }, [character, size, dark]);

  return (
    <div className="flex w-fit flex-col items-center gap-2">
      <div className="relative rounded-lg border bg-card" style={{ width: size + 2, height: size + 2 }}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          <GridLines />
        </svg>
        <div ref={box} role="img" aria-label={`Chữ ${character}`} className="relative" />
        {failed && (
          <span lang="zh-CN" className="absolute inset-0 grid place-items-center text-7xl">
            {character}
          </span>
        )}
      </div>
      {!failed && (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Xem cách viết chữ ${character}`}
          onClick={() => void writer.current?.animateCharacter()}
        >
          <Play /> Xem viết
        </Button>
      )}
    </div>
  );
}
