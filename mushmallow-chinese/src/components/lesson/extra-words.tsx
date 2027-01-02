"use client";

import { Check, Plus } from "lucide-react";

import { WordCard } from "@/components/lesson/word-card";
import { Button } from "@/components/ui/button";
import { addExtraWords, useProgress } from "@/lib/progress";
import type { Word } from "@/types/content";

/** Words on the topic from outside the HSK list. They join the review list only when the learner asks. */
export function ExtraWords({ words }: { words: Word[] }) {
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
          <WordCard key={word.id} word={word} />
        ))}
      </ul>
    </section>
  );
}
