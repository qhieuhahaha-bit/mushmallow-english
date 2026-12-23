"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";
import type { StoryQuestion } from "@/types/story";

function Question({ question }: { question: StoryQuestion }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const { text, answer, options } = question;
  return (
    <li>
      <h3 className="mb-3 font-medium">{text}</h3>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={chosen !== null}
            onClick={() => setChosen(option)}
            className={cn(
              "min-h-12 rounded-lg border bg-card px-4 py-2 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 enabled:hover:border-primary",
              chosen !== null && option === answer && "border-primary bg-accent font-medium text-accent-foreground",
              chosen === option && option !== answer && "border-seal text-seal",
            )}
          >
            {option}
          </button>
        ))}
      </div>
      <p role="status" className={cn("mt-2 min-h-6 font-medium", chosen === answer ? "text-primary" : "text-seal")}>
        {chosen !== null && (chosen === answer ? "Chính xác!" : `Đáp án là: ${answer}`)}
      </p>
    </li>
  );
}

export function StoryQuiz({ questions }: { questions: StoryQuestion[] }) {
  return (
    <section aria-labelledby="story-quiz" className="mt-12">
      <h2 id="story-quiz" className="mb-4 text-xl font-semibold">
        Bạn hiểu tới đâu?
      </h2>
      <ol className="grid gap-5">
        {questions.map((question) => (
          <Question key={question.text} question={question} />
        ))}
      </ol>
    </section>
  );
}
