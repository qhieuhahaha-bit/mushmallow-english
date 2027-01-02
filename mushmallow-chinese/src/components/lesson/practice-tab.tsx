"use client";

import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";

import { ChoiceExercise } from "@/components/lesson/choice-exercise";
import { OrderExercise } from "@/components/lesson/order-exercise";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { buildSession, type Question } from "@/lib/practice";
import { recordAnswers, recordPractice, useProgress } from "@/lib/progress";
import { useVoiceStatus } from "@/lib/speech";
import type { Unit } from "@/types/content";

interface Session {
  questions: Question[];
  results: boolean[];
  index: number;
}

export function PracticeTab({ unit }: { unit: Unit }) {
  const best = useProgress()?.units[unit.id]?.bestScore ?? null;
  const voice = useVoiceStatus();
  const audio = voice === "ready" || voice === "loading";
  const [session, setSession] = useState<Session | null>(null);

  const start = () => setSession({ questions: buildSession(unit, { audio }), results: [], index: 0 });

  if (!session) {
    return (
      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-xl font-semibold">Luyện tập bài này</h2>
        <p className="mt-1 max-w-prose text-muted-foreground">
          Chọn nghĩa của từ, {audio && "nghe rồi chọn chữ, "}và xếp từ thành câu.
          {!audio && " Phần nghe tạm bỏ qua vì thiết bị chưa có giọng đọc tiếng Trung."}
        </p>
        {best !== null && <p className="mt-3 font-medium">Điểm cao nhất: {best}%</p>}
        <Button size="lg" className="mt-5" onClick={start}>
          {best === null ? "Bắt đầu" : "Làm lại"} <ArrowRight />
        </Button>
      </section>
    );
  }

  const { questions, results, index } = session;
  const question = questions[index];
  const correct = results.filter(Boolean).length;

  if (!question) {
    const missed = questions.filter((_, i) => !results[i]);
    return (
      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-xl font-semibold">Kết quả</h2>
        <p className="my-3 text-5xl font-bold text-primary tabular-nums">
          {correct}/{questions.length}
        </p>
        {missed.length === 0 ? (
          <p>Đúng tất cả. Bạn đã nắm chắc bài này.</p>
        ) : (
          <>
            <h3 className="mb-2 font-semibold">Cần xem lại</h3>
            <ul className="grid gap-2">
              {missed.map((q) => (
                <li key={q.id}>
                  <span lang="zh-CN" className="font-medium">
                    {q.type === "ordering" ? q.exercise.sentence.hanzi : q.word.hanzi}
                  </span>{" "}
                  <span className="text-muted-foreground">
                    {q.type === "ordering" ? q.exercise.sentence.vi : `${q.word.pinyin}, ${q.word.meaning}`}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        <Button size="lg" className="mt-6" onClick={start}>
          <RotateCcw /> Làm lại
        </Button>
      </section>
    );
  }

  const answered = results.length > index;
  const answer = (right: boolean) => {
    const next = [...results, right];
    setSession({ ...session, results: next });
    recordAnswers([{ id: question.id, right }]);
    if (next.length === questions.length) {
      recordPractice(unit.id, Math.round((next.filter(Boolean).length / questions.length) * 100));
    }
  };

  return (
    <section className="rounded-xl border bg-card p-4 sm:p-6">
      <div className="mb-6 flex items-center gap-4">
        <Progress value={(results.length / questions.length) * 100} aria-label="Tiến độ bài tập" />
        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
          {index + 1}/{questions.length}
        </span>
      </div>
      {question.type === "ordering" ? (
        <OrderExercise key={question.id} question={question} onAnswer={answer} />
      ) : (
        <ChoiceExercise key={question.id} question={question} onAnswer={answer} />
      )}
      {answered && (
        <Button
          size="lg"
          autoFocus
          className="mt-6 max-sm:w-full"
          onClick={() => setSession({ ...session, index: index + 1 })}
        >
          {index + 1 === questions.length ? "Xem kết quả" : "Câu tiếp theo"} <ArrowRight />
        </Button>
      )}
    </section>
  );
}
