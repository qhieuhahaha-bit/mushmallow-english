import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CircleCheck } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { MistakeReview } from "@/components/review/mistake-review";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { exerciseHref } from "@/lib/content/exercise-href";
import { getMistakes } from "@/lib/learning/mistakes";

export const metadata: Metadata = { title: "Sổ lỗi sai" };

async function Mistakes() {
  const items = await getMistakes();
  if (!items) {
    return (
      <EmptyState
        title="Đăng nhập để dùng sổ lỗi sai"
        description="Câu bạn làm sai khi đã đăng nhập sẽ được lưu ở đây để ôn lại đúng lúc."
        action={
          <Button asChild>
            <Link href="/login?next=/mistakes">Đăng nhập</Link>
          </Button>
        }
      />
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        icon={CircleCheck}
        title="Sổ lỗi sai đang trống"
        description="Chưa có câu sai nào cần ôn. Làm thêm bài tập, câu sai sẽ tự được lưu vào đây."
        action={
          <Button asChild variant="outline">
            <Link href="/foundation/6/exercises">Làm bài tập lớp 6</Link>
          </Button>
        }
      />
    );
  }
  return (
    <MistakeReview
      items={items.map((m) => ({
        question: m.question,
        exercise: { ...m.exercise, href: exerciseHref(m.exercise.slug) },
        tags: m.tags,
        timesWrong: m.timesWrong,
        streak: m.streak,
        nextReviewAt: m.nextReviewAt,
        due: m.due,
      }))}
    />
  );
}

export default function Page() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Cá nhân"
        title="Sổ lỗi sai"
        description="Câu làm sai được lưu tự động. Làm lại đúng hai lần liên tiếp (cách nhau 3 ngày) là câu đó được khắc phục."
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Mistakes />
      </Suspense>
    </div>
  );
}
