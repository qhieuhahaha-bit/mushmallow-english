import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronLeft } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { TONE_CLASSES } from "@/components/tone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ieltsSkillCount } from "@/lib/content/ielts";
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
          const count = ieltsSkillCount(level.slug, s.slug);
          return (
            <li key={s.slug}>
              <Link
                href={`/ielts/${level.slug}/${s.slug}`}
                className={cn(
                  "group flex h-full items-start gap-3 rounded-xl border bg-card p-4 transition-shadow hover:shadow-md",
                  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                )}
              >
                <span
                  className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", tone.soft, tone.ink)}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-semibold">{s.title}</p>
                  <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{s.description}</p>
                  <p className="pt-1">
                    {count > 0 ? (
                      <Badge variant="sage">
                        {count} {s.slug === "vocabulary" ? "chủ đề" : "bài"}
                      </Badge>
                    ) : (
                      <Badge variant="muted">Đang biên soạn</Badge>
                    )}
                  </p>
                </div>
                <ArrowRight
                  className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
