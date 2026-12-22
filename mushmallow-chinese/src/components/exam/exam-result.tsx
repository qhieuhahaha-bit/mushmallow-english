"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";

import { ChineseSentence } from "@/components/chinese/chinese-sentence";
import { textLang } from "@/components/exam/exam-question";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { isCorrect, PASS_PERCENT, scoreQuestions, toPercent, type Answers } from "@/lib/exam";
import { closeExam, runSections, scoreRun, type ExamRun } from "@/lib/exam-run";
import { cn } from "@/lib/utils";
import type { ExamQuestion, MockExam } from "@/types/exam";

function ReviewItem({ question, number, answers }: { question: ExamQuestion; number: number; answers: Answers }) {
  const right = isCorrect(question, answers);
  const chosen = answers[question.id];
  return (
    <li className="rounded-xl border bg-card p-4 sm:p-6">
      <p className={cn("mb-3 flex items-center gap-1.5 font-semibold", right ? "text-primary" : "text-seal")}>
        {right ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
        Câu {number}: {right ? "đúng" : chosen === undefined ? "chưa làm" : "sai"}
      </p>
      <ChineseSentence sentence={question.sentence} />
      {question.type !== "cloze" && (
        <p lang={textLang(question.question)} className="mt-4 font-medium">
          {question.question}
        </p>
      )}
      <ul className="mt-2 flex flex-wrap gap-2">
        {question.options.map((option, i) => (
          <li
            key={option}
            className={cn(
              "rounded-lg border px-3 py-1",
              i === question.answer && "border-primary bg-accent text-accent-foreground",
              i === chosen && i !== question.answer && "border-seal text-seal",
            )}
          >
            <span lang="zh-CN">{option}</span>
            {i === question.answer && <span className="text-sm"> (đáp án)</span>}
            {i === chosen && i !== question.answer && <span className="text-sm"> (bạn chọn)</span>}
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-prose">{question.explanation}</p>
    </li>
  );
}

export function ExamResult({ exam, run }: { exam: MockExam; run: ExamRun }) {
  const sections = runSections(exam, run);
  const score = scoreRun(exam, run);
  const percent = toPercent(score);
  const numbered = sections.flatMap((section) => section.questions).map((question, i) => ({ question, number: i + 1 }));
  const missed = numbered.filter(({ question }) => !isCorrect(question, run.answers));
  const [onlyMissed, setOnlyMissed] = useState(missed.length > 0);

  return (
    <>
      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-xl font-semibold">Kết quả</h2>
        <p className="mt-2 text-5xl font-bold text-primary tabular-nums">{percent}%</p>
        <p className="mt-2">
          Đúng {score.correct}/{score.total} câu.{" "}
          {percent >= PASS_PERCENT ? "Bạn đạt đề này." : `Cần ${PASS_PERCENT}% để đạt đề này.`}
        </p>
        <dl className="mt-5 grid max-w-md gap-3">
          {sections.map((section) => {
            const part = scoreQuestions(section.questions, run.answers);
            return (
              <div key={section.id}>
                <dt className="flex justify-between">
                  <span>{section.title}</span>
                  <span className="tabular-nums">
                    {part.correct}/{part.total}
                  </span>
                </dt>
                <dd className="mt-1">
                  <Progress value={toPercent(part)} aria-label={section.title} />
                </dd>
              </div>
            );
          })}
        </dl>
        {sections.length < exam.sections.length && (
          <p className="mt-4 text-sm text-muted-foreground">Điểm này chưa gồm phần nghe.</p>
        )}
        <Button size="lg" variant="outline" className="mt-6" onClick={() => closeExam(exam)}>
          <RotateCcw /> Thi lại
        </Button>
      </section>
      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Đáp án và giải thích</h2>
          {missed.length > 0 && missed.length < numbered.length && (
            <Button variant="outline" onClick={() => setOnlyMissed(!onlyMissed)}>
              {onlyMissed ? `Xem cả ${numbered.length} câu` : `Chỉ xem ${missed.length} câu cần sửa`}
            </Button>
          )}
        </div>
        <ol className="grid gap-3">
          {(onlyMissed ? missed : numbered).map(({ question, number }) => (
            <ReviewItem key={question.id} question={question} number={number} answers={run.answers} />
          ))}
        </ol>
      </section>
    </>
  );
}
