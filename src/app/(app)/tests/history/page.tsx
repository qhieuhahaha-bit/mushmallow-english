import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ClipboardList, LogIn } from "lucide-react";

import { TagBreakdown } from "@/components/exam/exam-parts";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TEST_TYPE_LABEL } from "@/lib/content/tests";
import type { TestType } from "@/lib/content/schema";
import { getSkillStats, getTestHistory } from "@/lib/learning/attempts";

export const metadata: Metadata = { title: "Lịch sử làm đề" };

const fmtDate = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});
const fmtNum = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

async function History() {
  const [history, stats] = await Promise.all([getTestHistory(), getSkillStats()]);
  if (!history || !stats) {
    return (
      <EmptyState
        icon={LogIn}
        title="Cần đăng nhập"
        description="Đăng nhập để lưu và xem lại kết quả các đề đã làm."
        action={
          <Button asChild variant="sage">
            <Link href="/login?next=/tests/history">Đăng nhập</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="space-y-10">
      <section aria-labelledby="attempts" className="space-y-3">
        <h2 id="attempts" className="text-xl font-semibold">
          Các lần làm đề
        </h2>
        {history.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Chưa có lần làm đề nào"
            description="Làm một đề trong Test Center, kết quả sẽ hiện ở đây."
            action={
              <Button asChild variant="sage">
                <Link href="/tests">Mở Test Center</Link>
              </Button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {history.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/attempts?id=${a.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">
                      {a.testType ? TEST_TYPE_LABEL[a.testType as TestType] : "Bài tập"} ·{" "}
                      {fmtDate.format(new Date(a.submittedAt))}
                    </p>
                    <p className="font-semibold">{a.title}</p>
                  </div>
                  <p className="text-right font-semibold tabular-nums">
                    {a.band != null
                      ? `Band ${fmtNum.format(a.band)} · `
                      : a.scaled != null
                        ? `${fmtNum.format(a.scaled)}/10 · `
                        : ""}
                    {a.score != null && a.max != null ? `${fmtNum.format(a.score)}/${fmtNum.format(a.max)} câu` : ""}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="weak" className="space-y-3">
        <h2 id="weak" className="text-xl font-semibold">
          Tổng hợp theo dạng câu (mọi bài đã làm)
        </h2>
        {Object.keys(stats).length ? (
          <Card className="p-5">
            <TagBreakdown tags={stats} />
          </Card>
        ) : (
          <p className="text-sm text-muted-foreground">Chưa có dữ liệu. Bản đồ hiện sau khi bạn nộp bài đầu tiên.</p>
        )}
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/tests">
          <ChevronLeft aria-hidden /> Test Center
        </Link>
      </Button>
      <PageHeader
        eyebrow="Cá nhân"
        title="Lịch sử làm đề"
        description="Điểm từng lần làm và dạng câu bạn hay sai nhất, xếp từ yếu đến mạnh."
      />
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <History />
      </Suspense>
    </div>
  );
}
