"use client";

import { useState } from "react";

import { ExamGroup, instruction } from "@/components/exam/exam-group";
import { QuestionReview } from "@/components/exam/exam-result";
import { Button } from "@/components/ui/button";
import type { SavedQuestion } from "@/data/questions";
import { isAnswered, isCorrect, type Answers } from "@/lib/exam";

/** One question of a mock exam on its own, without the clock. */
export function ExamExercise({
  saved,
  onAnswer,
}: {
  saved: Extract<SavedQuestion, { kind: "exam" }>;
  onAnswer: (right: boolean) => void;
}) {
  const { section, part, group, question } = saved;
  const [answers, setAnswers] = useState<Answers>({});
  const [checked, setChecked] = useState(false);

  return (
    <div>
      <p className="mb-5 text-muted-foreground">{instruction(section.id, part)}</p>
      <ExamGroup
        section={section.id}
        part={part}
        // There is no recording that plays by itself here.
        group={section.id === "listening" ? { ...group, heard: true } : group}
        answers={answers}
        playing={null}
        only={question.id}
        onAnswer={(id, answer) => {
          if (!checked) setAnswers({ [id]: answer });
        }}
      />
      {checked ? (
        <div role="status" className="mt-6 border-t pt-6">
          <QuestionReview exam={saved.exam} run={{ answers, marks: {} }} group={group} question={question} />
        </div>
      ) : (
        <Button
          size="lg"
          className="mt-6 max-sm:w-full"
          disabled={!isAnswered(question, answers)}
          onClick={() => {
            setChecked(true);
            onAnswer(isCorrect(question, answers, {}) === true);
          }}
        >
          Kiểm tra
        </Button>
      )}
    </div>
  );
}
