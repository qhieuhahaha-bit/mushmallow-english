"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

import { SpeakButton } from "@/components/chinese/speak-button";
import type { WordGameProps } from "@/components/games/game";
import { RoundHeader } from "@/components/games/round-header";
import { Button } from "@/components/ui/button";
import { toneQuestions } from "@/lib/games";
import { cn } from "@/lib/utils";
import type { Word } from "@/types/content";

export function ToneGame({ words, onFinish }: WordGameProps) {
  const [questions] = useState(() => toneQuestions(words));
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [missed, setMissed] = useState<Word[]>([]);
  const question = questions[at];
  const isLast = at === questions.length - 1;

  if (!question) return null;
  const answer = question.word.pinyin.normalize("NFC");
  const right = at + (chosen === null ? 0 : 1) - missed.length;

  function next() {
    if (isLast) return onFinish({ score: right, missed });
    setChosen(null);
    setAt(at + 1);
  }

  return (
    <section aria-label="Bàn chơi" className="mx-auto max-w-xl">
      <RoundHeader at={at} total={questions.length} right={right} />
      <div className="mb-6 flex items-center gap-4">
        <SpeakButton text={question.word.hanzi} />
        <div>
          <h2 lang="zh-CN" className="text-5xl font-medium">
            {question.word.hanzi}
          </h2>
          <p className="mt-1 text-muted-foreground">{question.word.meaning}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {question.options.map((option) => (
          <button
            key={`${at}-${option}`}
            type="button"
            lang="zh-Latn-pinyin"
            disabled={chosen !== null}
            onClick={() => {
              setChosen(option);
              if (option !== answer) setMissed([...missed, question.word]);
            }}
            className={cn(
              "min-h-16 rounded-xl border-2 bg-card px-2 text-xl font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 enabled:hover:border-primary",
              chosen !== null && option === answer && "border-primary bg-accent text-accent-foreground",
              chosen === option && option !== answer && "border-seal text-seal",
            )}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="mt-6 flex min-h-12 items-center justify-between gap-4">
        <p role="status" className={cn("font-semibold", chosen === answer ? "text-primary" : "text-seal")}>
          {chosen !== null && (chosen === answer ? "Chính xác!" : `Đáp án là ${answer}`)}
        </p>
        {chosen !== null && (
          <Button size="lg" autoFocus onClick={next}>
            {isLast ? "Xem kết quả" : "Tiếp"} <ArrowRight />
          </Button>
        )}
      </div>
    </section>
  );
}
