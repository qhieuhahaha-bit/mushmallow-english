"use client";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { SpeakButton } from "@/components/chinese/speak-button";
import { POS_LABELS } from "@/components/lesson/words-tab";
import { useSettings } from "@/lib/settings";
import type { Word } from "@/types/content";

/** A word with its example, as a list item. */
export function WordCard({ word, children }: { word: Word; children?: React.ReactNode }) {
  const { showPinyin } = useSettings();
  return (
    <li className="flex flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex items-start gap-3">
        <SpeakButton text={word.hanzi} />
        <div className="min-w-0">
          <h3 className="leading-tight">
            <span lang="zh-CN" className="text-2xl font-medium">
              {word.hanzi}
            </span>{" "}
            {showPinyin && (
              <span lang="zh-Latn-pinyin" className="font-medium text-primary">
                {word.pinyin}
              </span>
            )}
          </h3>
          <p className="font-semibold">{word.meaning}</p>
          <p className="text-sm text-muted-foreground">
            {word.pos.map((pos) => POS_LABELS[pos]).join(", ")}
            {word.hanViet && `; Hán Việt: ${word.hanViet}`}
          </p>
        </div>
      </div>
      <ChineseSentence sentence={word.example} className="mt-auto border-t pt-4" />
      {children}
    </li>
  );
}
