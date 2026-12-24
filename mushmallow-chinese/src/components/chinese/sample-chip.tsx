"use client";

import { Volume2 } from "lucide-react";

import { useSpeak } from "@/components/chinese/use-speak";
import { cn } from "@/lib/utils";
import type { Sample } from "@/types/content";

/** A short example that is read aloud when pressed. Pinyin always shows, since it is what is being taught. */
export function SampleChip({ sample, className }: { sample: Sample; className?: string }) {
  const { play, playing, supported } = useSpeak();
  return (
    <button
      type="button"
      disabled={!supported}
      onClick={() => play(sample.hanzi)}
      className={cn(
        "flex min-h-14 items-center gap-3 rounded-lg border bg-card px-3 py-2 text-left transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60",
        playing && "border-primary bg-accent",
        className,
      )}
    >
      <span lang="zh-CN" className="shrink-0 text-2xl font-medium">
        {sample.hanzi}
      </span>
      <span className="min-w-0 flex-1 leading-snug">
        <span lang="zh-Latn-pinyin" className="block font-medium text-primary">
          {sample.pinyin}
        </span>
        <span className="block text-sm text-muted-foreground">{sample.meaning}</span>
        {sample.note && <span className="block text-sm font-medium">{sample.note}</span>}
      </span>
      <Volume2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}
