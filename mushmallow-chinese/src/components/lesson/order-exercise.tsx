"use client";

import { useState } from "react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { Feedback } from "@/components/lesson/feedback";
import { Button } from "@/components/ui/button";
import { isOrderCorrect, type OrderingQuestion } from "@/lib/practice";

const TOKEN =
  "min-h-12 rounded-lg border bg-card px-4 text-xl font-medium outline-none enabled:hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60";

export function OrderExercise({
  question,
  onAnswer,
}: {
  question: OrderingQuestion;
  onAnswer: (right: boolean) => void;
}) {
  const { tokens, exercise } = question;
  /** Positions in `tokens`, in the order picked; the same word can appear twice. */
  const [picked, setPicked] = useState<number[]>([]);
  const [right, setRight] = useState<boolean | null>(null);

  return (
    <div>
      <h2 className="font-semibold">Xếp các từ thành câu</h2>
      <p className="mt-1 text-lg">“{exercise.sentence.vi}”</p>
      <div
        role="group"
        aria-label="Câu của bạn"
        lang="zh-CN"
        className="my-5 flex min-h-17 flex-wrap items-center gap-2 rounded-lg border border-dashed p-2"
      >
        {picked.map((position) => (
          <button
            key={position}
            type="button"
            disabled={right !== null}
            onClick={() => setPicked(picked.filter((p) => p !== position))}
            className={TOKEN}
          >
            {tokens[position]}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Các từ còn lại" lang="zh-CN" className="flex min-h-12 flex-wrap gap-2">
        {tokens.map(
          (token, position) =>
            !picked.includes(position) && (
              <button
                key={position}
                type="button"
                disabled={right !== null}
                onClick={() => setPicked([...picked, position])}
                className={TOKEN}
              >
                {token}
              </button>
            ),
        )}
      </div>
      {right === null ? (
        <Button
          size="lg"
          className="mt-6 max-sm:w-full"
          disabled={picked.length < tokens.length}
          onClick={() => {
            const result = isOrderCorrect(
              exercise,
              picked.map((position) => tokens[position] ?? ""),
            );
            setRight(result);
            onAnswer(result);
          }}
        >
          Kiểm tra
        </Button>
      ) : (
        <Feedback right={right}>
          <ChineseSentence sentence={exercise.sentence} />
        </Feedback>
      )}
    </div>
  );
}
