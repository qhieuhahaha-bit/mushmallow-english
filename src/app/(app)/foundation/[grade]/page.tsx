import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { ComingSoon } from "@/components/states/coming-soon";
import { TONE_CLASSES } from "@/components/tone";
import { Button } from "@/components/ui/button";
import { FOUNDATION_SECTIONS, GRADES, gradeStage, isGrade } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return GRADES.map((grade) => ({ grade: String(grade) }));
}

function parseGrade(raw: string) {
  const grade = Number(raw);
  return /^\d+$/.test(raw) && isGrade(grade) ? grade : null;
}

export async function generateMetadata(props: PageProps<"/foundation/[grade]">): Promise<Metadata> {
  const grade = parseGrade((await props.params).grade);
  return { title: grade ? `Lớp ${grade}` : "Không tìm thấy" };
}

export default async function GradePage(props: PageProps<"/foundation/[grade]">) {
  const grade = parseGrade((await props.params).grade);
  if (!grade) notFound();

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/foundation">
          <ChevronLeft aria-hidden /> Tất cả các lớp
        </Link>
      </Button>
      <PageHeader
        eyebrow={`English Foundation · ${gradeStage(grade)}`}
        title={`Lớp ${grade}`}
        description="Mỗi mục bên dưới sẽ chứa bài học có định nghĩa, cách dùng, công thức, lỗi sai thường gặp, ví dụ Anh–Việt có phân tích và bài tập."
      />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FOUNDATION_SECTIONS.map((s) => {
          const tone = TONE_CLASSES[s.tone];
          const Icon = s.icon;
          return (
            <li key={s.slug} className="flex items-start gap-3 rounded-xl border bg-card p-4">
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", tone.soft, tone.ink)}>
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold">{s.title}</p>
                <p lang="en" className="text-xs text-muted-foreground">
                  {s.titleEn}
                </p>
                <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{s.description}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <ComingSoon
        phase={3}
        features={[
          grade === 6
            ? "Nội dung đầy đủ lớp 6 (được ưu tiên biên soạn trước)"
            : `Nội dung lớp ${grade} được bổ sung theo từng đợt sau khi hoàn thành lớp 6`,
          "Trang chi tiết cho từng mục và từng bài học",
          "Bài tập có chấm điểm, đáp án và giải thích",
          "Tìm kiếm bằng tiếng Anh và tiếng Việt (có dấu hoặc không dấu)",
        ]}
      />
    </div>
  );
}
