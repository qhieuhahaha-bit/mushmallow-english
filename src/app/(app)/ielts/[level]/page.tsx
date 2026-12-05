import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { ComingSoon } from "@/components/states/coming-soon";
import { TONE_CLASSES } from "@/components/tone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { findIeltsLevel, IELTS_LEVELS, skillsForLevel } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return IELTS_LEVELS.map((l) => ({ level: l.slug }));
}

export async function generateMetadata(props: PageProps<"/ielts/[level]">): Promise<Metadata> {
  const level = findIeltsLevel((await props.params).level);
  return { title: level ? `IELTS ${level.title}` : "Không tìm thấy" };
}

export default async function IeltsLevelPage(props: PageProps<"/ielts/[level]">) {
  const level = findIeltsLevel((await props.params).level);
  if (!level) notFound();

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/ielts">
          <ChevronLeft aria-hidden /> Tất cả cấp độ
        </Link>
      </Button>
      <PageHeader
        eyebrow={<Badge variant={level.tone}>Band {level.bandRange}</Badge>}
        title={`IELTS ${level.title}`}
        description={level.goal}
      />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {skillsForLevel(level).map((s) => {
          const tone = TONE_CLASSES[s.tone];
          const Icon = s.icon;
          return (
            <li key={s.slug} className="flex items-start gap-3 rounded-xl border bg-card p-4">
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", tone.soft, tone.ink)}>
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold">{s.title}</p>
                <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{s.description}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <ComingSoon
        phase={4}
        features={[
          level.slug === "beginner"
            ? "Nội dung đầy đủ cấp Beginner (được ưu tiên trước)"
            : `Nội dung cấp ${level.title} bổ sung theo từng đợt`,
          "Từ vựng theo chủ đề, flashcard và ôn tập ngắt quãng",
          "Bài Listening có audio, transcript và giải thích từng câu",
          "Bài Reading có đồng hồ, chấm điểm, band ước lượng và tô sáng bằng chứng",
          "Hướng dẫn Writing và Speaking (AI chữa bài ở Phase 7)",
        ]}
      />
    </div>
  );
}
