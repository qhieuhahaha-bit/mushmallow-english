"use client";

import { SpeakButton } from "@/components/chinese/speak-button";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import type { Sentence } from "@/types/content";

/** Characters, pinyin (when switched on), translation and audio for one sentence. */
export function ChineseSentence({ sentence, className }: { sentence: Sentence; className?: string }) {
  const { showPinyin } = useSettings();
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <SpeakButton text={sentence.hanzi} />
      <div className="min-w-0">
        <p lang="zh-CN" className="text-2xl leading-snug font-medium">
          {sentence.hanzi}
        </p>
        {showPinyin && (
          <p lang="zh-Latn-pinyin" className="text-primary">
            {sentence.pinyin}
          </p>
        )}
        <p className="text-muted-foreground">{sentence.vi}</p>
      </div>
    </div>
  );
}
