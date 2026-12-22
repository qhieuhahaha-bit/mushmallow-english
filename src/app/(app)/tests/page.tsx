import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GraduationCap, History } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { ieltsTestList } from "@/lib/content/tests";

export const metadata: Metadata = { title: "Test Center" };

const card =
  "group flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50";

export default function Page() {
  const ielts = ieltsTestList();
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Luyện tập"
        title="Test Center"
        description="Làm đề có đồng hồ, đánh dấu câu cần xem lại, tự lưu bài trên máy (mất mạng không mất bài). Nộp xong có điểm, giải thích từng câu và bản đồ điểm yếu."
      />

      <section aria-labelledby="ielts-tests" className="space-y-3">
        <h2 id="ielts-tests" className="flex items-center gap-2 text-xl font-semibold">
          <GraduationCap className="size-5 text-sky-ink" aria-hidden /> IELTS
        </h2>
        <Link href="/tests/ielts" className={card}>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-lg font-semibold">Đề IELTS</p>
            <p className="text-sm text-muted-foreground">
              Listening, Reading và mini mock. Thi thử nói nằm trong Speaking Studio.
            </p>
            <Badge variant="sky">{ielts.length} đề</Badge>
          </div>
          <ArrowRight className="mt-1 size-4 text-muted-foreground" aria-hidden />
        </Link>
      </section>

      <section aria-labelledby="history" className="space-y-3">
        <h2 id="history" className="flex items-center gap-2 text-xl font-semibold">
          <History className="size-5 text-lavender-ink" aria-hidden /> Kết quả của bạn
        </h2>
        <Link href="/tests/history" className={card}>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold">Lịch sử làm đề và bản đồ điểm yếu</p>
            <p className="text-sm text-muted-foreground">Cần đăng nhập để lưu kết quả.</p>
          </div>
          <ArrowRight className="mt-1 size-4 text-muted-foreground" aria-hidden />
        </Link>
      </section>
    </div>
  );
}
