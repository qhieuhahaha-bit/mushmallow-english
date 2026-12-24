"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { EmptyState } from "@/components/layout/page-header";
import { Flashcard } from "@/components/srs/flashcard";
import { useWords } from "@/components/srs/use-words";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToday } from "@/lib/day";
import { recordReview, useProgress } from "@/lib/progress";
import { dueCards, SESSION_SIZE } from "@/lib/srs";
import type { DayKey, SrsRating } from "@/types/progress";

interface Session {
  /** Word ids still to review; a forgotten word goes back to the end. */
  queue: string[];
  total: number;
  reviews: number;
  forgotten: string[];
}

function formatDay(day: DayKey) {
  const [, month, date] = day.split("-");
  return `${Number(date)}/${Number(month)}`;
}

export function Review() {
  const progress = useProgress();
  const today = useToday();
  const words = useWords();
  const [session, setSession] = useState<Session | null>(null);

  if (!progress || !today || !words) return <div className="min-h-80" aria-busy />;

  const cards = Object.values(progress.cards).filter((card) => words.has(card.wordId));
  const due = dueCards(progress.cards, today).filter((card) => words.has(card.wordId));
  const start = () => {
    const queue = due.slice(0, SESSION_SIZE).map((card) => card.wordId);
    setSession({ queue, total: queue.length, reviews: 0, forgotten: [] });
  };

  const current = session?.queue[0];
  const word = current === undefined ? undefined : words.get(current);
  const card = current === undefined ? undefined : progress.cards[current];

  if (session && word && card) {
    const rate = (rating: SrsRating) => {
      const forgot = rating === "again";
      recordReview(word.id, rating);
      setSession({
        ...session,
        queue: [...session.queue.slice(1), ...(forgot ? [word.id] : [])],
        reviews: session.reviews + 1,
        forgotten: forgot && !session.forgotten.includes(word.id) ? [...session.forgotten, word.id] : session.forgotten,
      });
    };
    const done = session.total - session.queue.length;
    return (
      <section aria-label="Thẻ ôn tập" className="mx-auto max-w-xl">
        <div className="mb-4 flex items-center gap-4">
          <Progress value={(done / session.total) * 100} aria-label="Tiến độ ôn tập" />
          <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
            {done}/{session.total} từ
          </span>
        </div>
        <Flashcard key={`${word.id}-${session.reviews}`} word={word} card={card} today={today} onRate={rate} />
        <p className="mt-4 text-sm text-muted-foreground max-sm:hidden">
          Phím tắt: Space để lật thẻ, 1 đến 4 để chọn mức nhớ.
        </p>
      </section>
    );
  }

  if (session) {
    return (
      <section className="rounded-xl border bg-card p-6">
        <h2 className="text-xl font-semibold">Đã ôn xong {session.total} từ</h2>
        {session.forgotten.length === 0 ? (
          <p className="mt-2">Bạn nhớ được tất cả ngay lần đầu.</p>
        ) : (
          <>
            <h3 className="mt-4 mb-2 font-semibold">Những từ đã quên trong lượt này</h3>
            <ul className="grid gap-2">
              {session.forgotten
                .flatMap((id) => words.get(id) ?? [])
                .map((forgotten) => (
                  <li key={forgotten.id}>
                    <span lang="zh-CN" className="font-medium">
                      {forgotten.hanzi}
                    </span>{" "}
                    <span className="text-muted-foreground">
                      <span lang="zh-Latn-pinyin">{forgotten.pinyin}</span>, {forgotten.meaning}
                    </span>
                  </li>
                ))}
            </ul>
          </>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {due.length > 0 && (
            <Button size="lg" onClick={start}>
              Ôn tiếp {Math.min(due.length, SESSION_SIZE)} từ <ArrowRight />
            </Button>
          )}
          <Button asChild size="lg" variant={due.length > 0 ? "outline" : "default"}>
            <Link href="/">Về Tổng quan</Link>
          </Button>
        </div>
      </section>
    );
  }

  if (cards.length === 0) {
    return (
      <>
        <EmptyState title="Chưa có từ nào để ôn">
          Học xong phần Từ vựng của một bài HSK, các từ của bài đó sẽ tự vào đây.
        </EmptyState>
        <Button asChild size="lg" className="mt-6">
          <Link href="/hsk">
            Chọn bài học <ArrowRight />
          </Link>
        </Button>
      </>
    );
  }

  if (due.length === 0) {
    const next = cards.map((c) => c.due).sort()[0]!;
    const count = cards.filter((c) => c.due === next).length;
    return (
      <EmptyState title="Hôm nay không còn từ nào cần ôn">
        Lần ôn tiếp theo là ngày {formatDay(next)}, với {count} từ. Bạn đang có {cards.length.toLocaleString("vi-VN")}{" "}
        từ trong danh sách.
      </EmptyState>
    );
  }

  return (
    <section className="rounded-xl border bg-card p-6">
      <p className="text-5xl font-bold text-primary tabular-nums">{due.length.toLocaleString("vi-VN")}</p>
      <h2 className="mt-1 text-xl font-semibold">từ cần ôn hôm nay</h2>
      <p className="mt-2 max-w-prose text-muted-foreground">
        Nhìn chữ Hán, tự nhớ cách đọc và nghĩa rồi mới lật thẻ. Bạn càng nhớ rõ thì từ càng lâu quay lại.
        {due.length > SESSION_SIZE && ` Mỗi lượt có ${SESSION_SIZE} từ.`}
      </p>
      <Button size="lg" className="mt-5" onClick={start}>
        Bắt đầu ôn <ArrowRight />
      </Button>
    </section>
  );
}
