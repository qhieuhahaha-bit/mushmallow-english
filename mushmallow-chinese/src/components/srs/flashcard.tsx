"use client";

import { useEffect, useRef, useState } from "react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { SpeakButton } from "@/components/chinese/speak-button";
import { Button } from "@/components/ui/button";
import { describeInterval, reviewCard } from "@/lib/srs";
import { cn } from "@/lib/utils";
import type { Word } from "@/types/content";
import type { DayKey, SrsCard, SrsRating } from "@/types/progress";

const RATINGS: { rating: SrsRating; label: string }[] = [
  { rating: "again", label: "Quên" },
  { rating: "hard", label: "Khó" },
  { rating: "good", label: "Tốt" },
  { rating: "easy", label: "Dễ" },
];

const FACE = "col-start-1 row-start-1 flex min-w-0 flex-col rounded-xl border bg-card p-6 backface-hidden";

/** Give it a new `key` for every card, so the next answer is never visible while turning back. */
export function Flashcard({
  word,
  card,
  today,
  onRate,
}: {
  word: Word;
  card: SrsCard;
  today: DayKey;
  onRate: (rating: SrsRating) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const good = useRef<HTMLButtonElement>(null);

  // Space or Enter turns the card and then means "Tốt", because that button takes the focus.
  useEffect(() => {
    if (flipped) good.current?.focus({ preventScroll: true });
  }, [flipped]);

  useEffect(() => {
    if (!flipped) return;
    const onKey = (event: KeyboardEvent) => {
      const choice = RATINGS[Number(event.key) - 1];
      if (choice && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) onRate(choice.rating);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, onRate]);

  return (
    <div>
      <div className="perspective-distant">
        <div
          className={cn(
            "grid min-h-80 transition-transform duration-500 transform-3d motion-reduce:transition-none",
            flipped && "rotate-y-180",
          )}
        >
          <div inert={flipped} className={cn(FACE, "items-center justify-center gap-6")}>
            <p lang="zh-CN" className="text-center text-6xl font-medium sm:text-7xl">
              {word.hanzi}
            </p>
            <SpeakButton text={word.hanzi} />
          </div>
          <div inert={!flipped} className={cn(FACE, "rotate-y-180 justify-center gap-5")}>
            <div className="flex items-center gap-4">
              <SpeakButton text={word.hanzi} />
              <div className="min-w-0">
                <p>
                  <span lang="zh-CN" className="mr-2 text-3xl font-medium">
                    {word.hanzi}
                  </span>
                  <span lang="zh-Latn-pinyin" className="text-lg text-primary">
                    {word.pinyin}
                  </span>
                </p>
                <p className="text-lg font-semibold">{word.meaning}</p>
              </div>
            </div>
            <ChineseSentence sentence={word.example} className="border-t pt-5" />
          </div>
        </div>
      </div>
      <div className="mt-4 min-h-16">
        {flipped ? (
          <div role="group" aria-label="Bạn nhớ từ này thế nào?" className="grid grid-cols-4 gap-2">
            {RATINGS.map(({ rating, label }) => (
              <Button
                key={rating}
                ref={rating === "good" ? good : undefined}
                variant={rating === "good" ? "default" : "outline"}
                className={cn("h-16 flex-col gap-0 px-1", rating === "again" && "text-seal hover:text-seal")}
                onClick={() => onRate(rating)}
              >
                <span className="text-base font-semibold">{label}</span>
                <span className="text-xs font-normal opacity-90">
                  {describeInterval(reviewCard(card, rating, today).intervalDays)}
                </span>
              </Button>
            ))}
          </div>
        ) : (
          <Button autoFocus size="lg" className="h-16 w-full" onClick={() => setFlipped(true)}>
            Lật thẻ
          </Button>
        )}
      </div>
    </div>
  );
}
