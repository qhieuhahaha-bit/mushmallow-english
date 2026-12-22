import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft } from "lucide-react";

import { BlockRenderer } from "@/components/content/block-renderer";
import { MistakeBox } from "@/components/content/mistake-box";
import { ContentProvenance } from "@/components/content/review-status-badge";
import { PageHeader } from "@/components/page-header";
import { DayStudy, type DayContent } from "@/components/roadmap/day-study";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { IELTS_SKILL_OF_LESSON_KIND } from "@/lib/content/ielts";
import { findPrompt } from "@/lib/content/prompts";
import { getBundle, toPublicQuestion } from "@/lib/content/repository";
import { dayItems, findDay, getRoadmap, roadmapDays, weekItems, weekMistakes, type PlacedDay } from "@/lib/content/roadmap";
import { getRoadmapProgress } from "@/lib/learning/roadmap";
import { PROGRAMME_DAYS, spread, stepsOf } from "@/lib/learning/roadmap-core";
import { flashcardFromItem } from "@/lib/learning/vocab";

type Props = PageProps<"/roadmap/[day]">;

export function generateStaticParams() {
  return roadmapDays().map((d) => ({ day: String(d.day) }));
}

async function resolve(props: Props): Promise<PlacedDay | null> {
  const { day } = await props.params;
  return /^[1-9]\d?$/.test(day) ? findDay(Number(day)) : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const d = await resolve(props);
  return d ? { title: `Ngày ${d.day}: ${d.titleEn}`, description: d.goalVi } : { title: "Không tìm thấy" };
}

/** Longest deck of a revision step. */
const MAX_REVISION_CARDS = 30;

const lessonOf = (slug: string) => getBundle().lessons.find((l) => l.slug === slug)!;
const lessonHref = (slug: string) => {
  const l = lessonOf(slug);
  return `/ielts/${l.level}/${IELTS_SKILL_OF_LESSON_KIND[l.lessonKind]}/${l.slug}`;
};

function dayContent(d: PlacedDay): DayContent {
  const items = d.vocab ? dayItems(d) : d.review ? weekItems(d.review.weeks) : { words: [], collocations: [] };
  const cards = (list: typeof items.words) =>
    spread(list, MAX_REVISION_CARDS).map((i) => flashcardFromItem(i, "ielts"));
  const quiz = d.quiz ? getBundle().exercises.find((e) => e.slug === d.quiz)! : null;
  return {
    day: d.day,
    steps: stepsOf(d),
    lessonSlug: d.lesson ?? null,
    quiz: quiz && {
      slug: quiz.slug,
      title: quiz.title,
      instructions: quiz.instructions,
      questions: quiz.questions.map(toPublicQuestion),
    },
    words: cards(items.words),
    collocations: cards(items.collocations),
    paraphrase: d.paraphrase,
    speaking: d.speaking
      ? {
          tip: d.speaking.tipVi,
          prompts: d.speaking.prompts.map((slug) => {
            const p = findPrompt(slug)!;
            return {
              slug: p.slug,
              skill: p.skill,
              title: p.title,
              part: p.task.replace("part", "Part "),
              text: p.text,
              cueCard: p.cueCard,
              target: p.target,
              timeLimitMin: p.timeLimitMin,
            };
          }),
        }
      : null,
  };
}

function LessonStep({ d }: { d: PlacedDay }) {
  const lesson = lessonOf(d.lesson!);
  return (
    <div className="space-y-5">
      <div>
        <p lang="en" className="font-serif text-2xl font-semibold">
          {lesson.titleEn}
        </p>
        <p className="text-muted-foreground">{lesson.titleVi}</p>
      </div>
      <article lang="vi" className="space-y-5">
        <BlockRenderer blocks={lesson.blocks} />
      </article>
      <ContentProvenance meta={lesson.meta} />
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link href={lessonHref(lesson.slug)} className="font-medium underline underline-offset-4">
          Mở bài đầy đủ và bài tập thêm
        </Link>
        {d.related.map((slug) => (
          <Link key={slug} href={lessonHref(slug)} className="font-medium underline underline-offset-4">
            Đọc thêm: <span lang="en">{lessonOf(slug).titleEn}</span>
          </Link>
        ))}
      </p>
    </div>
  );
}

function ErrorsStep({ weeks }: { weeks: number[] }) {
  return (
    <div className="space-y-6">
      <p>
        Che phần câu đúng, tự sửa câu sai rồi đối chiếu. Những câu bạn từng làm sai nằm trong{" "}
        <Link href="/mistakes" className="font-medium underline underline-offset-4">
          Sổ lỗi sai
        </Link>
        .
      </p>
      {weekMistakes(weeks).map((g) => (
        <section key={g.href} className="space-y-3">
          <h3 className="font-semibold">
            <Link href={g.href} lang="en" className="hover:underline">
              {g.lesson}
            </Link>
          </h3>
          {g.mistakes.map((m) => (
            <MistakeBox key={m.wrong} wrong={m.wrong} right={m.right} explanation={m.explanation} />
          ))}
        </section>
      ))}
    </div>
  );
}

async function Study({ d }: { d: PlacedDay }) {
  const progress = await getRoadmapProgress();
  const saved = progress?.days.get(d.day);
  return (
    <DayStudy
      key={d.day}
      content={dayContent(d)}
      signedIn={progress !== null}
      initial={{ steps: saved?.steps ?? [], seconds: saved?.seconds ?? 0, completed: !!saved?.completedAt }}
      lesson={d.lesson ? <LessonStep d={d} /> : undefined}
      errors={d.review ? <ErrorsStep weeks={d.review.weeks} /> : undefined}
    />
  );
}

export default async function RoadmapDayPage(props: Props) {
  const d = await resolve(props);
  if (!d) notFound();
  const phase = getRoadmap().phases.find((p) => p.phase === d.phase)!;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/roadmap">
          <ChevronLeft aria-hidden /> Lộ trình 90 ngày
        </Link>
      </Button>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant="butter">
              Ngày {d.day}/{PROGRAMME_DAYS}
            </Badge>
            <span>
              Giai đoạn {phase.phase}: {phase.titleVi}
            </span>
          </span>
        }
        title={d.titleEn}
        description={
          <>
            <span className="block text-lg text-foreground">{d.titleVi}</span>
            <span className="mt-1 block">{d.goalVi}</span>
          </>
        }
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Study d={d} />
      </Suspense>
      <nav aria-label="Ngày trước và ngày sau" className="flex justify-between gap-3">
        {d.day > 1 ? (
          <Button asChild variant="ghost">
            <Link href={`/roadmap/${d.day - 1}`}>
              <ArrowLeft aria-hidden /> Ngày {d.day - 1}
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {d.day < PROGRAMME_DAYS && (
          <Button asChild variant="ghost">
            <Link href={`/roadmap/${d.day + 1}`}>
              Ngày {d.day + 1} <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
      </nav>
    </div>
  );
}
