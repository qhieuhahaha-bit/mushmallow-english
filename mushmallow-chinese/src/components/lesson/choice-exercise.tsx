"use client";

import { useState } from "react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { SpeakButton } from "@/components/chinese/speak-button";
import { Feedback } from "@/components/lesson/feedback";
import type { ChoiceQuestion } from "@/lib/practice";
import { cn } from "@/lib/utils";

export function ChoiceExercise({
  question,
  onAnswer,
}: {
  question: ChoiceQuestion;
  onAnswer: (right: boolean) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const { word, options, type } = question;
  const listening = type === "listening";

  return (
    <div>
      <h2 className="font-semibold">{listening ? "Nghe và chọn chữ Hán" : "Từ này nghĩa là gì?"}</h2>
      <div className="my-6 flex min-h-16 items-center gap-4">
        {/* The label must not give the answer away to screen readers. */}
        <SpeakButton
          text={word.hanzi}
          label={listening ? "Nghe từ cần chọn" : undefined}
          className={listening ? "size-16 [&_svg]:size-7" : undefined}
        />
        {!listening && (
          <p lang="zh-CN" className="text-5xl font-medium">
            {word.hanzi}
          </p>
        )}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            lang={listening ? "zh-CN" : undefined}
            disabled={chosen !== null}
            onClick={() => {
              setChosen(option.id);
              onAnswer(option.id === word.id);
            }}
            className={cn(
              "min-h-14 rounded-lg border bg-card px-4 py-2 text-left font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 enabled:hover:border-primary",
              listening && "text-2xl",
              chosen !== null && option.id === word.id && "border-primary bg-accent text-accent-foreground",
              chosen === option.id && option.id !== word.id && "border-seal text-seal",
            )}
          >
            {listening ? option.hanzi : option.meaning}
          </button>
        ))}
      </div>
      {chosen !== null && (
        <Feedback right={chosen === word.id}>
          <p className="mb-3">
            <span lang="zh-CN" className="text-xl font-medium">
              {word.hanzi}
            </span>{" "}
            <span lang="zh-Latn-pinyin" className="text-primary">
              {word.pinyin}
            </span>
            : {word.meaning}
          </p>
          <ChineseSentence sentence={word.example} />
        </Feedback>
      )}
    </div>
  );
}
