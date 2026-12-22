"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { SpeakButton } from "@/components/chinese/speak-button";
import type { WordGameProps } from "@/components/games/game";
import { Progress } from "@/components/ui/progress";
import { speedQuestions, SPEED_SECONDS } from "@/lib/games";
import { useSettings } from "@/lib/settings";
import { speak, useVoiceStatus } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { Word } from "@/types/content";

const WRONG_PAUSE_MS = 900;

export function SpeedGame({ words, onFinish }: WordGameProps) {
  const { speechRate } = useSettings();
  const canHear = useVoiceStatus() === "ready";
  const [questions] = useState(() => speedQuestions(words));
  const [endsAt] = useState(() => Date.now() + SPEED_SECONDS * 1000);
  const [left, setLeft] = useState(SPEED_SECONDS);
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  const [missed, setMissed] = useState<Word[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const question = questions[at];

  const tick = useEffectEvent(() => {
    const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
    if (seconds === 0 || !question) onFinish({ score: right, missed });
    else setLeft(seconds);
  });
  useEffect(() => {
    const timer = setInterval(() => tick(), 200);
    return () => clearInterval(timer);
  }, []);

  const read = useEffectEvent((text: string) => {
    if (canHear) speak(text, speechRate);
  });
  const text = question?.word.hanzi;
  useEffect(() => {
    if (text !== undefined) read(text);
  }, [text, canHear]);

  const next = useEffectEvent(() => {
    setWrong(null);
    setAt(at + 1);
  });
  useEffect(() => {
    if (wrong === null) return;
    const timer = setTimeout(() => next(), WRONG_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [wrong]);

  if (!question) return <div className="min-h-80" aria-busy />;

  function answer(option: Word) {
    if (!question) return;
    if (option.id === question.word.id) {
      setRight(right + 1);
      setAt(at + 1);
    } else {
      setMissed([...missed, question.word]);
      setWrong(option.id);
    }
  }

  return (
    <section aria-label="Bàn chơi" className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center gap-4">
        <Progress value={(left / SPEED_SECONDS) * 100} aria-label="Thời gian còn lại" />
        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
          {left} giây, đúng {right}
        </span>
      </div>
      <div className="mb-6 flex min-h-20 items-center justify-center gap-4">
        {canHear ? (
          <SpeakButton text={question.word.hanzi} label="Nghe lại" className="size-20 [&_svg]:size-8" />
        ) : (
          <p lang="zh-Latn-pinyin" className="text-4xl font-semibold text-primary">
            {question.word.pinyin}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {question.options.map((option) => (
          <button
            key={`${at}-${option.id}`}
            type="button"
            lang="zh-CN"
            disabled={wrong !== null}
            onClick={() => answer(option)}
            className={cn(
              "min-h-24 rounded-xl border-2 bg-card px-2 text-3xl font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 enabled:hover:border-primary",
              wrong !== null && option.id === question.word.id && "border-primary bg-accent text-accent-foreground",
              wrong === option.id && "border-seal text-seal",
            )}
          >
            {option.hanzi}
          </button>
        ))}
      </div>
    </section>
  );
}
