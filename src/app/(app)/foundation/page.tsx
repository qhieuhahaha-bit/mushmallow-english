import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { exercisesFor } from "@/lib/content/repository";
import { GRADES, gradeStage } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "English Foundation" };

const GRADE_TONES = [
  "bg-sage-soft border-sage",
  "bg-sky-soft border-sky",
  "bg-butter-soft border-butter",
  "bg-blush-soft border-blush",
  "bg-lavender-soft border-lavender",
  "bg-sage-soft border-sage",
  "bg-sky-soft border-sky",
];

export default function FoundationPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="English Foundation"
        title="Tiếng Anh phổ thông lớp 6 – 12"
        description="Theo Chương trình GDPT 2018, tham khảo chủ đề và phạm vi ngữ pháp của Global Success và i-Learn Smart World. Mỗi lớp gồm 10 mục: IPA, ngữ pháp, từ vựng, collocation, phrasal verb, họ từ, trọng âm, bài tập, đề kiểm tra và trò chơi."
      />
      {(["THCS", "THPT"] as const).map((stage) => (
        <section key={stage} aria-labelledby={`stage-${stage}`} className="space-y-3">
          <h2 id={`stage-${stage}`} className="text-xl font-semibold">
            {stage === "THCS" ? "Trung học cơ sở" : "Trung học phổ thông"}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GRADES.filter((g) => gradeStage(g) === stage).map((grade) => (
              <li key={grade}>
                <Link
                  href={`/foundation/${grade}`}
                  className={cn(
                    "group flex h-full flex-col justify-between gap-6 rounded-xl border p-5 transition-shadow hover:shadow-md",
                    "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    GRADE_TONES[grade - 6],
                  )}
                >
                  <div className="space-y-2">
                    <span className="text-sm font-medium text-muted-foreground">Grade {grade}</span>
                    <p className="font-serif text-3xl font-semibold">Lớp {grade}</p>
                    {grade === 6 ? (
                      <Badge variant="sage">Có nội dung</Badge>
                    ) : exercisesFor(grade).length > 0 ? (
                      <Badge variant="butter">Đang biên soạn (bản nháp)</Badge>
                    ) : (
                      <Badge variant="muted">Chưa có nội dung</Badge>
                    )}
                  </div>
                  <span className="flex items-center gap-1 text-sm font-medium">
                    Xem lộ trình{" "}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
