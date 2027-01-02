"use client";

import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { ListenButton } from "@/components/chinese/listen-button";
import { MixedText } from "@/components/chinese/mixed-text";
import { Lines } from "@/components/handbook/lines";
import { Feedback } from "@/components/lesson/feedback";
import { Button } from "@/components/ui/button";
import { recordAnswers } from "@/lib/progress";
import { cn } from "@/lib/utils";
import type { HandbookQuestion } from "@/types/handbook";

/** The answer moves from place to place, in the same way on the server and in the browser. */
function optionsOf({ answer, others }: HandbookQuestion, index: number) {
  const at = (index * 2 + 1) % (others.length + 1);
  return [...others.slice(0, at), answer, ...others.slice(at)];
}

export function QuizQuestion({
  question,
  index,
  onAnswer,
}: {
  question: HandbookQuestion;
  /** Decides the place of the answer. */
  index: number;
  onAnswer: (right: boolean) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [before, after] = question.prompt.split("{}");
  return (
    <>
      {question.audio && (
        <div className="mt-3 mb-4">
          <ListenButton
            key={question.id}
            lines={question.audio.map(({ hanzi, speaker }) => ({ text: hanzi, speaker }))}
            label="Nghe đoạn thoại"
          />
        </div>
      )}
      <p lang="zh-CN" className="mt-2 text-2xl leading-relaxed font-medium">
        {before}
        <span className="mx-1 inline-block w-12 border-b-2 border-primary" aria-hidden />
        <span className="sr-only" lang="vi">
          {" "}
          chỗ trống{" "}
        </span>
        {after}
      </p>
      <p className="mb-5 text-muted-foreground">{question.hint ?? question.sentence.vi}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {optionsOf(question, index).map((option) => (
          <button
            key={option}
            type="button"
            lang="zh-CN"
            disabled={chosen !== null}
            onClick={() => {
              setChosen(option);
              onAnswer(option === question.answer);
            }}
            className={cn(
              "min-h-14 rounded-lg border bg-card px-4 py-2 text-left text-xl font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 enabled:hover:border-primary",
              chosen !== null && option === question.answer && "border-primary bg-accent text-accent-foreground",
              chosen === option && option !== question.answer && "border-seal text-seal",
            )}
          >
            {option}
          </button>
        ))}
      </div>
      {chosen !== null && (
        <Feedback right={chosen === question.answer}>
          <ChineseSentence sentence={question.sentence} />
          <p className="mt-3">
            <MixedText>{question.why}</MixedText>
          </p>
          {question.audio && (
            <>
              <h3 className="mt-5 mb-3 font-semibold">Lời thoại</h3>
              <Lines lines={question.audio} />
            </>
          )}
        </Feedback>
      )}
    </>
  );
}

export function Quiz({ questions }: { questions: HandbookQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [right, setRight] = useState(0);
  const question = questions[index];

  if (!question) {
    return (
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <p role="status" className="mb-4 text-lg font-semibold">
          Bạn đúng {right}/{questions.length} câu.
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            setIndex(0);
            setRight(0);
          }}
        >
          <RotateCcw /> Làm lại
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-4 sm:p-6">
      <p className="text-sm text-muted-foreground tabular-nums">
        Câu {index + 1}/{questions.length}
      </p>
      <QuizQuestion
        key={question.id}
        question={question}
        index={index}
        onAnswer={(isRight) => {
          setAnswered(true);
          recordAnswers([{ id: question.id, right: isRight }]);
          if (isRight) setRight(right + 1);
        }}
      />
      {answered && (
        <Button
          className="mt-4"
          onClick={() => {
            setAnswered(false);
            setIndex(index + 1);
          }}
        >
          {index + 1 < questions.length ? "Câu tiếp theo" : "Xem kết quả"} <ArrowRight />
        </Button>
      )}
    </div>
  );
}
