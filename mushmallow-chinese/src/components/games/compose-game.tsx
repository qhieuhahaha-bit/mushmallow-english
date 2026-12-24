"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

import { SpeakButton } from "@/components/chinese/speak-button";
import type { GameResult } from "@/components/games/game";
import { RoundHeader } from "@/components/games/round-header";
import { Button } from "@/components/ui/button";
import COMPOUNDS from "@/data/compounds.json";
import { compoundQuestions, isCompound, type Compound } from "@/lib/games";
import { cn } from "@/lib/utils";

export function ComposeGame({ onFinish }: { onFinish: (result: GameResult) => void }) {
  const [questions] = useState(() => compoundQuestions(COMPOUNDS));
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [missed, setMissed] = useState<Compound[]>([]);
  const question = questions[at];
  if (!question) return null;

  const { compound, tiles } = question;
  const answered = chosen.length === 2;
  const isRight = isCompound(compound, chosen);
  const isLast = at === questions.length - 1;
  const right = at + (answered ? 1 : 0) - missed.length;

  function choose(part: string) {
    if (chosen.includes(part)) return setChosen(chosen.filter((other) => other !== part));
    const now = [...chosen, part];
    setChosen(now);
    if (now.length === 2 && !isCompound(compound, now)) setMissed([...missed, compound]);
  }

  function next() {
    if (isLast) return onFinish({ score: right, missed });
    setChosen([]);
    setAt(at + 1);
  }

  return (
    <section aria-label="Bàn chơi" className="mx-auto max-w-xl">
      <RoundHeader at={at} total={questions.length} right={right} />
      <div className="mb-6 flex items-center gap-5">
        <span
          lang="zh-CN"
          className={cn(
            "flex size-28 shrink-0 items-center justify-center rounded-xl border-2 bg-card text-6xl font-medium",
            !answered && "border-dashed text-muted-foreground",
            answered && (isRight ? "border-primary" : "border-seal"),
          )}
        >
          {answered ? compound.hanzi : "?"}
        </span>
        <div>
          <h2 lang="zh-Latn-pinyin" className="text-2xl font-semibold text-primary">
            {compound.pinyin}
          </h2>
          <p className="text-lg">{compound.meaning}</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {tiles.map((part) => {
          const isChosen = chosen.includes(part);
          return (
            <button
              key={`${at}-${part}`}
              type="button"
              lang="zh-CN"
              aria-pressed={isChosen}
              disabled={answered}
              onClick={() => choose(part)}
              className={cn(
                "min-h-20 rounded-xl border-2 bg-card text-4xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 enabled:hover:border-primary",
                isChosen && "border-primary bg-accent text-accent-foreground",
                answered && isChosen && !compound.parts.includes(part) && "border-seal bg-card text-seal",
                answered && compound.parts.includes(part) && "border-primary bg-accent text-accent-foreground",
              )}
            >
              {part}
            </button>
          );
        })}
      </div>
      <div role="status">
        {answered && (
          <div className="mt-6 rounded-xl border bg-card p-4">
            <p className={cn("font-semibold", isRight ? "text-primary" : "text-seal")}>
              {isRight ? "Chính xác!" : "Chưa đúng."}{" "}
              <span lang="zh-CN">
                {compound.parts.join(" + ")} = {compound.hanzi}
              </span>
            </p>
            <p className="mt-1">{compound.story}</p>
          </div>
        )}
      </div>
      {answered && (
        <div className="mt-4 flex items-center justify-between gap-4">
          <SpeakButton text={compound.hanzi} />
          <Button size="lg" autoFocus onClick={next}>
            {isLast ? "Xem kết quả" : "Tiếp"} <ArrowRight />
          </Button>
        </div>
      )}
    </section>
  );
}
