"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { QuestionCard, initialResponses, isAnswered } from "@/components/exercise/exercise-runner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PublicQuestion } from "@/lib/content/repository";
import { reviewMistake, type ReviewResult } from "@/lib/learning/actions";
import { tagLabel } from "@/lib/learning/tag-labels";

export interface MistakeView {
  question: PublicQuestion;
  exercise: { slug: string; title: string; href: string | null };
  tags: string[];
  timesWrong: number;
  streak: number;
  nextReviewAt: string | null;
  due: boolean;
}

function When({ at, due }: { at: string | null; due: boolean }) {
  if (due) return <Badge variant="blush">Đến hạn ôn</Badge>;
  return (
    <Badge variant="muted">
      Ôn lại {at ? new Date(at).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : ""}
    </Badge>
  );
}

function Item({ m, index }: { m: MistakeView; index: number }) {
  const [value, setValue] = useState(() => initialResponses([m.question])[m.question.key] ?? "");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const check = () =>
    start(async () => {
      setError(null);
      const r = await reviewMistake({ question: m.question.key, response: value });
      if (r.ok) setResult(r);
      else setError(r.message);
    });

  return (
    <li className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <When at={m.nextReviewAt} due={m.due} />
        <span className="text-muted-foreground">Sai {m.timesWrong} lần</span>
        {m.tags.slice(0, 2).map((t) => (
          <Badge key={t} variant="muted">
            {tagLabel(t)}
          </Badge>
        ))}
        {m.exercise.href ? (
          <Link href={m.exercise.href} className="underline underline-offset-4">
            {m.exercise.title}
          </Link>
        ) : (
          <span className="text-muted-foreground">{m.exercise.title}</span>
        )}
      </div>
      <QuestionCard
        index={index}
        question={m.question}
        value={value}
        onChange={setValue}
        graded={result?.ok ? result.graded : null}
        evidenceLabel="Xem trong bài"
      />
      {result?.ok && (
        <p role="status" className="text-sm">
          {result.graded.correct
            ? result.resolved
              ? "Đúng rồi! Câu này đã được khắc phục và rời khỏi sổ lỗi sai."
              : "Đúng! Mình sẽ cho bạn ôn lại sau 3 ngày. Đúng thêm một lần nữa là xong."
            : "Chưa đúng. Mình sẽ cho bạn ôn lại vào ngày mai."}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-blush-ink">
          {error}
        </p>
      )}
      {!result && (
        <Button onClick={check} disabled={pending || !isAnswered(m.question, value)}>
          {pending ? "Đang chấm…" : "Kiểm tra"}
        </Button>
      )}
    </li>
  );
}

/** Mistakes the learner can re-answer; "due" ones first, with a switch to see all. */
export function MistakeReview({ items }: { items: MistakeView[] }) {
  const due = items.filter((m) => m.due);
  const [all, setAll] = useState(due.length === 0);
  const shown = all ? items : due;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-muted-foreground">
          {due.length} câu đến hạn ôn · {items.length} câu trong sổ
        </p>
        {due.length > 0 && items.length > due.length && (
          <Button variant="outline" size="sm" onClick={() => setAll((v) => !v)}>
            {all ? "Chỉ hiện câu đến hạn" : "Hiện tất cả"}
          </Button>
        )}
      </div>
      <ul className="space-y-8">
        {shown.map((m, i) => (
          <Item key={m.question.key} m={m} index={i + 1} />
        ))}
      </ul>
    </div>
  );
}
