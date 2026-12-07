import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Repeat2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FlashcardDeck } from "@/components/vocab/flashcard-deck";
import { formatInterval } from "@/lib/learning/srs";
import { getDueCards } from "@/lib/learning/vocab";

export const metadata: Metadata = { title: "Ôn tập hôm nay" };

async function Due() {
  const due = await getDueCards();
  if (!due) {
    return <EmptyState icon={Repeat2} title="Cần đăng nhập" description="Đăng nhập để xem các từ đến hạn ôn." />;
  }
  if (due.totalCards === 0) {
    return (
      <EmptyState
        icon={Repeat2}
        title="Chưa có từ nào trong lịch ôn"
        description="Mở một chủ đề từ vựng, học bằng flashcard và đánh giá mức nhớ: từ đó sẽ được xếp lịch ôn tại đây."
        action={
          <Button asChild variant="sage">
            <Link href="/ielts/beginner/vocabulary">Chọn chủ đề từ vựng</Link>
          </Button>
        }
      />
    );
  }
  if (due.cards.length === 0) {
    return (
      <EmptyState
        icon={Repeat2}
        title="Hôm nay bạn đã ôn xong"
        description={`Bạn có ${due.totalCards} từ trong lịch ôn.${due.nextDue ? ` Lượt ôn tiếp theo: ${formatInterval(due.nextDue)}.` : ""}`}
      />
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {due.dueCount} từ đến hạn ôn
        {due.dueCount > due.cards.length ? `, lượt này ôn ${due.cards.length} từ đầu tiên` : ""}. Phím tắt:{" "}
        <kbd>Space</kbd> lật thẻ, <kbd>1</kbd>–<kbd>4</kbd> chọn mức nhớ.
      </p>
      <FlashcardDeck items={due.cards} />
    </div>
  );
}

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        eyebrow="Luyện tập"
        title="Ôn tập hôm nay"
        description="Flashcard ôn tập ngắt quãng (thuật toán FSRS): từ bạn hay quên sẽ quay lại sớm, từ đã nhớ chắc được giãn lịch."
      />
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <Due />
      </Suspense>
    </div>
  );
}
