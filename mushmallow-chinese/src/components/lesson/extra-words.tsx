"use client";

import { Check, Plus } from "lucide-react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { SpeakButton } from "@/components/chinese/speak-button";
import { POS_LABELS } from "@/components/lesson/words-tab";
import { Button } from "@/components/ui/button";
import { addExtraWords, useProgress } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import type { Word } from "@/types/content";

/** Words on the topic from outside the HSK list. They join the review list only when the learner asks. */
export function ExtraWords({ words }: { words: Word[] }) {
  const { showPinyin } = useSettings();
  const progress = useProgress();
  const missing = words.filter((word) => !progress?.cards[word.id]);
  if (words.length === 0) return null;

  return (
    <section aria-labelledby="extra-words" className="mt-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="extra-words" className="text-2xl font-bold tracking-tight">
            Từ mở rộng ({words.length})
          </h2>
          <p className="mt-1 max-w-prose text-muted-foreground">
            Từ hay gặp cùng chủ đề, nằm ngoài danh sách từ của cấp này. Học thêm để nói chuyện được nhiều hơn.
          </p>
        </div>
        {progress && missing.length === 0 ? (
          <p className="flex items-center gap-1.5 font-medium text-primary">
            <Check className="size-4" aria-hidden /> Đã có trong danh sách ôn tập
          </p>
        ) : (
          <Button variant="outline" disabled={!progress} onClick={() => addExtraWords(missing.map((word) => word.id))}>
            <Plus /> Thêm {missing.length} từ vào ôn tập
          </Button>
        )}
      </div>
      <ul className="grid gap-3 lg:grid-cols-2">
        {words.map((word) => (
          <li key={word.id} className="flex flex-col gap-4 rounded-xl border bg-card p-4">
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
          </li>
        ))}
      </ul>
    </section>
  );
}
