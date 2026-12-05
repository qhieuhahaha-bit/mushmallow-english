import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronLeft } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { TONE_CLASSES } from "@/components/tone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  exercisesFor,
  familiesFor,
  lessonsFor,
  SECTION_GROUP,
  SECTION_LESSON_KIND,
  unitsOf,
  wordListsFor,
} from "@/lib/content/repository";
import { LATER_PHASE, parseGrade } from "@/lib/foundation";
import { FOUNDATION_SECTIONS, GRADES, gradeStage, type Grade } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return GRADES.map((grade) => ({ grade: String(grade) }));
}

export async function generateMetadata(props: PageProps<"/foundation/[grade]">): Promise<Metadata> {
  const grade = parseGrade((await props.params).grade);
  return { title: grade ? `Lớp ${grade}` : "Không tìm thấy" };
}

function sectionCount(grade: Grade, slug: string): string | null {
  if (SECTION_LESSON_KIND[slug]) {
    const n = lessonsFor(grade, SECTION_LESSON_KIND[slug]).length;
    return n ? `${n} bài học` : null;
  }
  if (SECTION_GROUP[slug]) {
    const n = wordListsFor(grade, SECTION_GROUP[slug]).reduce((s, f) => s + f.items.length, 0);
    return n ? `${n} mục` : null;
  }
  if (slug === "word-families") {
    const n = familiesFor(grade).length;
    return n ? `${n} họ từ` : null;
  }
  if (slug === "exercises") {
    const list = exercisesFor(grade);
    return list.length ? `${list.length} bài · ${list.reduce((s, e) => s + e.questions.length, 0)} câu` : null;
  }
  return null;
}

export default async function GradePage(props: PageProps<"/foundation/[grade]">) {
  const grade = parseGrade((await props.params).grade);
  if (!grade) notFound();
  const units = unitsOf(grade);

  return (
    <div className="space-y-10">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/foundation">
          <ChevronLeft aria-hidden /> Tất cả các lớp
        </Link>
      </Button>
      <PageHeader
        eyebrow={`English Foundation · ${gradeStage(grade)}`}
        title={`Lớp ${grade}`}
        description={
          units.length
            ? "Theo chủ đề sách Global Success. Chọn một mục để học: mỗi bài có định nghĩa, cách dùng, công thức, ví dụ Anh–Việt có phân tích, lỗi sai thường gặp và bài tập có chấm điểm."
            : `Nội dung lớp ${grade} đang được biên soạn sau lớp 6. Các mục bên dưới sẽ mở dần theo từng đợt.`
        }
      />

      <section aria-labelledby="sections" className="space-y-3">
        <h2 id="sections" className="text-xl font-semibold">
          Các mục học
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FOUNDATION_SECTIONS.map((s) => {
            const tone = TONE_CLASSES[s.tone];
            const Icon = s.icon;
            const count = sectionCount(grade, s.slug);
            const later = LATER_PHASE[s.slug];
            return (
              <li key={s.slug}>
                <Link
                  href={`/foundation/${grade}/${s.slug}`}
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
                    <p lang="en" className="text-xs text-muted-foreground">
                      {s.titleEn}
                    </p>
                    <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{s.description}</p>
                    <div className="pt-2">
                      {later ? (
                        <Badge variant="muted">Mở ở Phase {later}</Badge>
                      ) : count ? (
                        <Badge variant="sage">{count}</Badge>
                      ) : (
                        <Badge variant="muted">Đang biên soạn</Badge>
                      )}
                    </div>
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
      </section>

      {units.length > 0 && (
        <section aria-labelledby="units" className="space-y-3">
          <h2 id="units" className="text-xl font-semibold">
            Chủ đề theo sách ({units.length} unit)
          </h2>
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {units.map((u) => {
              const words = wordListsFor(grade, "vocabulary").find((f) => f.resolvedTopic?.slug === u.slug);
              return (
                <li key={u.slug} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-butter-soft text-sm font-semibold text-butter-ink">
                    {u.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p lang="en" className="truncate font-medium">
                      {u.titleEn}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">{u.titleVi}</p>
                  </div>
                  {words ? (
                    <Link
                      href={`/foundation/${grade}/vocabulary/${u.slug}`}
                      className="shrink-0 text-sm font-medium text-sky-ink underline-offset-4 hover:underline"
                    >
                      Từ vựng
                    </Link>
                  ) : (
                    <span className="shrink-0 text-xs text-muted-foreground">Đang soạn</span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
