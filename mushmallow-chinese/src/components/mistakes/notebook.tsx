"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { QuizQuestion } from "@/components/handbook/quiz";
import { Loading } from "@/components/layout/loading";
import { EmptyState } from "@/components/layout/page-header";
import { ChoiceExercise } from "@/components/lesson/choice-exercise";
import { OrderExercise } from "@/components/lesson/order-exercise";
import { ExamExercise } from "@/components/mistakes/exam-exercise";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { SavedQuestion } from "@/data/questions";
import type { Question } from "@/lib/practice";
import { openMistakes, recordAnswers, useProgress } from "@/lib/progress";
import { useVoiceStatus } from "@/lib/speech";
import { useModule } from "@/lib/use-module";

const load = () => import("@/data/questions").then((module) => module.QUESTIONS);

const SESSION_SIZE = 20;

type Item = { saved: SavedQuestion; practice?: Question };

interface Session {
  items: Item[];
  index: number;
  results: boolean[];
}

function Exercise({ item: { saved, practice }, onAnswer }: { item: Item; onAnswer: (right: boolean) => void }) {
  if (saved.kind === "exam") return <ExamExercise saved={saved} onAnswer={onAnswer} />;
  if (saved.kind === "quiz") return <QuizQuestion question={saved.question} index={0} onAnswer={onAnswer} />;
  if (practice?.type === "ordering") return <OrderExercise question={practice} onAnswer={onAnswer} />;
  return practice && <ChoiceExercise question={practice} onAnswer={onAnswer} />;
}

/** Where the mistakes come from, with the number of each. */
function Sources({ questions }: { questions: SavedQuestion[] }) {
  const counts = new Map<string, { source: string; count: number }>();
  for (const { href, source } of questions) {
    counts.set(href, { source, count: (counts.get(href)?.count ?? 0) + 1 });
  }
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-xl font-semibold">Sai ở đâu</h2>
      <ul className="divide-y rounded-xl border bg-card">
        {[...counts].map(([href, { source, count }]) => (
          <li key={href}>
            <Link
              href={href}
              className="flex min-h-12 items-center justify-between gap-4 rounded-xl px-4 py-2 outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              <span>{source}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">{count} câu</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Notebook() {
  const progress = useProgress();
  const questions = useModule(load);
  const voice = useVoiceStatus();
  const [session, setSession] = useState<Session | null>(null);

  if (!progress || !questions) return <Loading>Đang mở sổ…</Loading>;

  const open = openMistakes(progress).flatMap((id) => questions.get(id) ?? []);
  const silent = voice === "missing" || voice === "unsupported";
  const ready = open.filter((saved) => !(silent && saved.kind === "practice" && saved.needsVoice));
  const start = () =>
    setSession({
      items: ready
        .slice(0, SESSION_SIZE)
        .map((saved) => ({ saved, practice: saved.kind === "practice" ? saved.build(Math.random) : undefined })),
      index: 0,
      results: [],
    });

  const item = session?.items[session.index];
  if (session && item) {
    const { items, index, results } = session;
    const answer = (right: boolean) => {
      setSession({ ...session, results: [...results, right] });
      recordAnswers([{ id: item.saved.id, right }]);
    };
    return (
      <section className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-3 flex items-center gap-4">
          <Progress value={(results.length / items.length) * 100} aria-label="Tiến độ làm lại" />
          <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
            {index + 1}/{items.length}
          </span>
        </div>
        <p className="mb-5 text-sm text-muted-foreground">{item.saved.source}</p>
        <Exercise key={item.saved.id} item={item} onAnswer={answer} />
        {results.length > index && (
          <Button
            size="lg"
            autoFocus
            className="mt-6 max-sm:w-full"
            onClick={() => setSession({ ...session, index: index + 1 })}
          >
            {index + 1 === items.length ? "Xem kết quả" : "Câu tiếp theo"} <ArrowRight />
          </Button>
        )}
      </section>
    );
  }

  if (open.length === 0) {
    return (
      <>
        <EmptyState title={session ? "Đã làm đúng hết" : "Sổ đang trống"}>
          {session
            ? "Không còn câu nào trong sổ. Câu sai mới sẽ tự vào đây."
            : "Khi bạn làm sai một câu ở phần Luyện tập, Cẩm nang hoặc Thi thử, câu đó sẽ tự vào đây."}
        </EmptyState>
        <Button asChild size="lg" className="mt-6">
          <Link href="/hsk">
            Chọn bài học <ArrowRight />
          </Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <section className="rounded-xl border bg-card p-6">
        {session && (
          <p role="status" className="mb-4 text-lg font-semibold">
            Lượt vừa rồi bạn đúng {session.results.filter(Boolean).length}/{session.items.length} câu.
          </p>
        )}
        <p className="text-5xl font-bold text-primary tabular-nums">{open.length.toLocaleString("vi-VN")}</p>
        <h2 className="mt-1 text-xl font-semibold">câu cần làm lại</h2>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Câu mới sai làm trước.{ready.length > SESSION_SIZE && ` Mỗi lượt có ${SESSION_SIZE} câu.`}
          {ready.length < open.length &&
            ` ${open.length - ready.length} câu nghe phải đợi, vì thiết bị chưa có giọng đọc tiếng Trung.`}
        </p>
        <Button size="lg" className="mt-5" disabled={ready.length === 0} onClick={start}>
          {session ? "Làm tiếp" : "Bắt đầu"} <ArrowRight />
        </Button>
      </section>
      <Sources questions={open} />
    </>
  );
}
