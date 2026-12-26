import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, SearchX } from "lucide-react";

import { AttemptReviewList } from "@/components/exam/attempt-review";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { testHref } from "@/lib/content/tests";
import { getAttemptReview } from "@/lib/learning/attempts";

export const metadata: Metadata = { title: "Xem lại bài làm" };

const fmtNum = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const fmtDate = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

async function Review({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const id = (await searchParams).id;
  const r = typeof id === "string" ? await getAttemptReview(id) : null;
  if (!r) {
    return (
      <EmptyState
        icon={SearchX}
        title="Không tìm thấy bài làm"
        description="Bài làm này không tồn tại hoặc không thuộc tài khoản của bạn."
        action={
          <Button asChild variant="sage">
            <Link href="/tests/history">Về lịch sử làm đề</Link>
          </Button>
        }
      />
    );
  }
  const { attempt: a } = r;
  const wrong = Object.values(r.graded).filter((g) => !g.correct).length;
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={`Nộp lúc ${fmtDate.format(new Date(a.submittedAt))}`}
        title={a.title}
        description={
          <>
            {a.band != null && <>Band ước lượng {fmtNum.format(a.band)} · </>}
            Đúng {fmtNum.format(a.score ?? 0)}/{fmtNum.format(a.max ?? 0)} câu · {wrong} câu sai hoặc bỏ trống
          </>
        }
        actions={
          r.test && (
            <Button asChild variant="sage">
              <Link href={testHref(r.test)}>Làm lại đề này</Link>
            </Button>
          )
        }
      />
      <AttemptReviewList
        sections={r.sections.map((s) => ({
          slug: s.slug,
          title: s.title,
          passage: s.exercise.passage,
          listening: s.exercise.listening,
          questions: s.questions,
        }))}
        graded={r.graded}
        flagged={r.flagged}
      />
    </div>
  );
}

export default function Page(props: PageProps<"/attempts">) {
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/tests/history">
          <ChevronLeft aria-hidden /> Lịch sử làm đề
        </Link>
      </Button>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Review searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
