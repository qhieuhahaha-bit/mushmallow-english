import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Repeat2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { MistakeReview } from "@/components/review/mistake-review";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FlashcardDeck } from "@/components/vocab/flashcard-deck";
import { exerciseHref } from "@/lib/content/exercise-href";
import { getMistakes } from "@/lib/learning/mistakes";
import { reviewBuckets } from "@/lib/learning/notebook-core";
import { formatInterval } from "@/lib/learning/srs";
import { getReviewCards, type ReviewCard } from "@/lib/learning/vocab";

export const metadata: Metadata = { title: "Trung tâm ôn tập" };

/** Cards per sitting. */
const BATCH = 30;

function Deck({ cards, empty, note }: { cards: ReviewCard[]; empty: string; note?: string }) {
  if (!cards.length) return <p className="rounded-xl border bg-card p-6">{empty}</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {note}
        {cards.length > BATCH && ` Lượt này ôn ${BATCH} thẻ đầu tiên.`} Phím tắt: <kbd>Space</kbd> lật thẻ, <kbd>1</kbd>–<kbd>4</kbd> chọn mức nhớ.
      </p>
      <FlashcardDeck items={cards.slice(0, BATCH).map((c) => c.item)} />
    </div>
  );
}

async function Center() {
  const [cards, mistakes] = await Promise.all([getReviewCards(), getMistakes()]);
  if (!cards || !mistakes) {
    return (
      <EmptyState
        icon={Repeat2}
        title="Cần đăng nhập"
        description="Lịch ôn được tính riêng cho từng người học."
        action={
          <Button asChild>
            <Link href="/login?next=/review">Đăng nhập</Link>
          </Button>
        }
      />
    );
  }
  const grammar = mistakes.filter((m) => m.tags.some((t) => t.startsWith("grammar.")));
  if (!cards.length && !grammar.length) {
    return (
      <EmptyState
        icon={Repeat2}
        title="Chưa có gì trong lịch ôn"
        description="Học từ bằng flashcard, lưu mục vào sổ tay hoặc làm bài tập: từ mới và câu sai sẽ tự quay lại đây đúng lúc."
        action={
          <Button asChild variant="sage">
            <Link href="/ielts/beginner/vocabulary">Chọn chủ đề từ vựng</Link>
          </Button>
        }
      />
    );
  }
  const now = new Date();
  const b = reviewBuckets(cards, now);
  const next = cards.find((c) => new Date(c.due) > now);
  const tabs = [
    ["today", "Hôm nay", b.today.length],
    ["overdue", "Quá hạn", b.overdue.length],
    ["difficult", "Từ khó", b.difficult.length],
    ["grammar", "Ngữ pháp khó", grammar.length],
    ["mastered", "Đã nhớ chắc", b.mastered.length],
  ] as const;
  const first = b.overdue.length ? "overdue" : "today";
  return (
    <Tabs defaultValue={first} className="space-y-5">
      <TabsList className="h-auto flex-wrap" aria-label="Nhóm ôn tập">
        {tabs.map(([id, label, n]) => (
          <TabsTrigger key={id} value={id}>
            {label} <span className="tabular-nums">({n})</span>
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="today">
        <Deck
          cards={b.today}
          empty={`Hôm nay không còn thẻ nào đến hạn.${next ? ` Lượt ôn tiếp theo: ${formatInterval(next.due)}.` : ""}`}
          note={`${b.today.length} thẻ đến hạn hôm nay.`}
        />
      </TabsContent>
      <TabsContent value="overdue">
        <Deck cards={b.overdue} empty="Không có thẻ nào bị quá hạn." note={`${b.overdue.length} thẻ đến hạn từ những ngày trước.`} />
      </TabsContent>
      <TabsContent value="difficult">
        <Deck
          cards={b.difficult}
          empty="Chưa có từ nào bị quên nhiều lần."
          note="Từ bạn đã quên từ hai lần hoặc thường chấm là khó. Ôn trước hạn cũng được tính vào lịch."
        />
      </TabsContent>
      <TabsContent value="grammar" className="space-y-3">
        {grammar.length ? (
          <MistakeReview
            items={grammar.map((m) => ({
              question: m.question,
              exercise: { ...m.exercise, href: exerciseHref(m.exercise.slug) },
              tags: m.tags,
              timesWrong: m.timesWrong,
              streak: m.streak,
              nextReviewAt: m.nextReviewAt,
              due: m.due,
            }))}
          />
        ) : (
          <p className="rounded-xl border bg-card p-6">Không có câu ngữ pháp nào đang sai.</p>
        )}
        <Link href="/mistakes" className="inline-block font-medium underline underline-offset-4">
          Mở sổ lỗi sai đầy đủ
        </Link>
      </TabsContent>
      <TabsContent value="mastered" className="space-y-3">
        <p className="text-sm text-muted-foreground">Mục dự kiến còn nhớ ít nhất 30 ngày nữa. Chúng vẫn quay lại khi đến hạn.</p>
        {b.mastered.length ? (
          <ul className="grid gap-x-6 rounded-xl border bg-card p-5 sm:grid-cols-2">
            {b.mastered.map((c) => (
              <li key={c.item.entryId ?? `${c.item.ref.type}-${c.item.ref.headword}-${c.item.ref.pos}`} className="py-1.5">
                <span lang="en" className="font-medium">
                  {c.item.ref.headword}
                </span>
                <span className="text-muted-foreground">: {c.item.meaningVi}</span> <Badge variant="sage">ôn {formatInterval(c.due)}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border bg-card p-6">Chưa có mục nào. Cứ ôn đều, danh sách này sẽ dài ra.</p>
        )}
      </TabsContent>
    </Tabs>
  );
}

export default function Page() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <PageHeader
        eyebrow="Luyện tập"
        title="Trung tâm ôn tập"
        description="Ôn tập ngắt quãng theo thuật toán FSRS: từ hay quên quay lại sớm, từ đã nhớ được giãn lịch."
      />
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <Center />
      </Suspense>
    </div>
  );
}
