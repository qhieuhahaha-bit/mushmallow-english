import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, Clock3, ListChecks } from "lucide-react";

import { BlockRenderer } from "@/components/content/block-renderer";
import { Callout } from "@/components/content/callout";
import { ContentProvenance } from "@/components/content/review-status-badge";
import { ExerciseRunner } from "@/components/exercise/exercise-runner";
import { ReadingView } from "@/components/ielts/reading-view";
import { LessonProgressButton } from "@/components/foundation/lesson-progress";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WordCard } from "@/components/vocab/word-card";
import {
  exerciseBySlug,
  exercisesFor,
  exercisesForLesson,
  lessonBySlug,
  lessonsFor,
  SECTION_GROUP,
  SECTION_LESSON_KIND,
  SECTION_OF_LESSON_KIND,
  publicQuestions,
  unitsOf,
  wordListForUnit,
  wordListsFor,
} from "@/lib/content/repository";
import { wordAnchor } from "@/lib/anchors";
import { findSection, FOCUS_LABEL, parseGrade, sectionKind } from "@/lib/foundation";
import { getLessonStatus } from "@/lib/learning/progress";
import { GRADES, type Grade, type SectionDef } from "@/lib/navigation";

type Props = PageProps<"/foundation/[grade]/[section]/[slug]">;

export function generateStaticParams() {
  const params = GRADES.flatMap((g) => {
    const grade = String(g);
    return [
      ...Object.keys(SECTION_LESSON_KIND).flatMap((section) =>
        lessonsFor(g, SECTION_LESSON_KIND[section]).map((l) => ({ grade, section, slug: l.slug })),
      ),
      ...Object.keys(SECTION_GROUP).flatMap((section) =>
        wordListsFor(g, SECTION_GROUP[section]).flatMap((f) =>
          f.resolvedTopic ? [{ grade, section, slug: f.resolvedTopic.slug }] : [],
        ),
      ),
      ...exercisesFor(g).map((e) => ({ grade, section: "exercises", slug: e.slug })),
    ];
  });
  return params;
}

type Resolved =
  | { kind: "lesson"; grade: Grade; section: SectionDef; lesson: NonNullable<ReturnType<typeof lessonBySlug>> }
  | { kind: "words"; grade: Grade; section: SectionDef; list: NonNullable<ReturnType<typeof wordListForUnit>> }
  | { kind: "exercise"; grade: Grade; section: SectionDef; exercise: NonNullable<ReturnType<typeof exerciseBySlug>> };

async function resolve(props: Props): Promise<Resolved | null> {
  const params = await props.params;
  const grade = parseGrade(params.grade);
  const section = findSection(params.section);
  if (!grade || !section) return null;
  const kind = sectionKind(section.slug);
  if (kind === "lessons") {
    const lesson = lessonBySlug(grade, params.slug);
    // The URL's section must match the lesson's kind: no duplicate pages.
    return lesson && SECTION_OF_LESSON_KIND[lesson.lessonKind] === section.slug
      ? { kind: "lesson", grade, section, lesson }
      : null;
  }
  if (kind === "words") {
    const list = wordListForUnit(grade, SECTION_GROUP[section.slug], params.slug);
    return list ? { kind: "words", grade, section, list } : null;
  }
  if (kind === "exercises") {
    const exercise = exerciseBySlug(grade, params.slug);
    return exercise ? { kind: "exercise", grade, section, exercise } : null;
  }
  return null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const r = await resolve(props);
  if (!r) return { title: "Không tìm thấy" };
  if (r.kind === "lesson") return { title: `${r.lesson.titleEn} · Lớp ${r.grade}`, description: r.lesson.summary };
  if (r.kind === "words") return { title: `${r.section.title}: ${r.list.resolvedTopic?.titleEn} · Lớp ${r.grade}` };
  return { title: `${r.exercise.title} · Lớp ${r.grade}` };
}

export default async function FoundationItemPage(props: Props) {
  const r = await resolve(props);
  if (!r) notFound();
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={`/foundation/${r.grade}/${r.section.slug}`}>
          <ChevronLeft aria-hidden /> {r.section.title} · Lớp {r.grade}
        </Link>
      </Button>
      {r.kind === "lesson" && <LessonView r={r} />}
      {r.kind === "words" && <WordListView r={r} />}
      {r.kind === "exercise" && <ExerciseView r={r} />}
    </div>
  );
}

async function LessonStatus({ slug }: { slug: string }) {
  const status = await getLessonStatus(slug);
  return <LessonProgressButton slug={slug} initial={status} />;
}

function LessonView({ r }: { r: Extract<Resolved, { kind: "lesson" }> }) {
  const { lesson, grade, section } = r;
  const siblings = lessonsFor(grade, lesson.lessonKind);
  const i = siblings.findIndex((l) => l.slug === lesson.slug);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  const practice = exercisesForLesson(lesson.slug);

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            {lesson.resolvedTopic?.unit ? (
              <Badge variant="butter">
                Unit {lesson.resolvedTopic.unit}: {lesson.resolvedTopic.titleEn}
              </Badge>
            ) : (
              <Badge variant="muted">Dùng chung cho cả lớp {grade}</Badge>
            )}
            {lesson.estMinutes && (
              <span className="flex items-center gap-1">
                <Clock3 className="size-3.5" aria-hidden /> Khoảng {lesson.estMinutes} phút
              </span>
            )}
          </span>
        }
        title={lesson.titleEn}
        description={
          <>
            <span className="block text-lg text-foreground">{lesson.titleVi}</span>
            {lesson.summary && <span className="mt-1 block">{lesson.summary}</span>}
          </>
        }
      />
      <ContentProvenance meta={lesson.meta} />

      <article lang="vi" className="space-y-5">
        <BlockRenderer blocks={lesson.blocks} />
      </article>

      <section aria-labelledby="practice" className="space-y-3 rounded-xl border bg-card p-5">
        <h2 id="practice" className="text-lg font-semibold">
          Luyện tập và tiến độ
        </h2>
        {practice.length ? (
          <ul className="flex flex-wrap gap-2">
            {practice.map((e) => (
              <li key={e.slug}>
                <Button asChild variant="sage" className="h-auto min-h-9 py-2 text-left whitespace-normal">
                  <Link href={`/foundation/${grade}/exercises/${e.slug}`}>
                    <ListChecks aria-hidden /> {e.title} ({e.questions.length} câu)
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Bài tập cho bài học này đang được biên soạn.</p>
        )}
        <Suspense fallback={<Skeleton className="h-10 w-56" />}>
          <LessonStatus slug={lesson.slug} />
        </Suspense>
      </section>

      <nav aria-label="Bài trước và bài sau" className="grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Button asChild variant="outline" className="h-auto justify-start py-3 whitespace-normal">
            <Link href={`/foundation/${grade}/${section.slug}/${prev.slug}`}>
              <ArrowLeft aria-hidden />
              <span className="text-left">
                <span className="block text-xs text-muted-foreground">Bài trước</span>
                <span lang="en">{prev.titleEn}</span>
              </span>
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {next && (
          <Button asChild variant="outline" className="h-auto justify-end py-3 whitespace-normal">
            <Link href={`/foundation/${grade}/${section.slug}/${next.slug}`}>
              <span className="text-right">
                <span className="block text-xs text-muted-foreground">Bài sau</span>
                <span lang="en">{next.titleEn}</span>
              </span>
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
      </nav>
    </>
  );
}

function WordListView({ r }: { r: Extract<Resolved, { kind: "words" }> }) {
  const { list, grade, section } = r;
  const topic = list.resolvedTopic;
  const unit = unitsOf(grade).find((u) => u.slug === topic?.slug);
  const practice = exercisesFor(grade).filter(
    (e) => e.resolvedTopic?.slug === topic?.slug && (e.focus === "vocabulary" || e.focus === "word_form"),
  );
  return (
    <>
      <PageHeader
        eyebrow={unit ? `Unit ${unit.number} · ${section.title}` : section.title}
        title={topic?.titleEn ?? section.title}
        description={`${topic?.titleVi ?? ""} · ${list.items.length} mục. Bấm biểu tượng loa để nghe phát âm (giọng đọc của trình duyệt).`}
      />
      <nav aria-label="Danh sách từ" className="flex flex-wrap gap-2">
        {list.items.map((item) => (
          <a
            key={item.headword}
            href={`#${wordAnchor(item.headword)}`}
            lang="en"
            className="rounded-full border bg-card px-3 py-1 text-sm hover:bg-accent"
          >
            {item.headword}
          </a>
        ))}
      </nav>
      {practice.length > 0 && (
        <Callout tone="tip" title="Luyện tập">
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            {practice.map((e) => (
              <Link
                key={e.slug}
                href={`/foundation/${grade}/exercises/${e.slug}`}
                className="font-medium underline underline-offset-4"
              >
                {e.title}
              </Link>
            ))}
          </span>
        </Callout>
      )}
      <ul className="space-y-5">
        {list.items.map((item) => (
          <li key={item.headword} id={wordAnchor(item.headword)} className="scroll-mt-24">
            <WordCard item={item} />
          </li>
        ))}
      </ul>
    </>
  );
}

function ExerciseView({ r }: { r: Extract<Resolved, { kind: "exercise" }> }) {
  const { exercise, grade } = r;
  const lesson = exercise.lessonSlug ? lessonsFor(grade).find((l) => l.slug === exercise.lessonSlug) : null;
  return (
    <>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            {exercise.resolvedTopic?.unit && <Badge variant="butter">Unit {exercise.resolvedTopic.unit}</Badge>}
            <Badge variant="lavender">{FOCUS_LABEL[exercise.focus]}</Badge>
            <span>{exercise.questions.length} câu</span>
          </span>
        }
        title={exercise.title}
        description={exercise.instructions}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ContentProvenance meta={exercise.meta} />
        {lesson && (
          <Button asChild variant="outline" size="sm">
            <Link href={`/foundation/${grade}/${SECTION_OF_LESSON_KIND[lesson.lessonKind]}/${lesson.slug}`}>
              Xem lại bài học: <span lang="en">{lesson.titleEn}</span>
            </Link>
          </Button>
        )}
      </div>
      {exercise.passage ? (
        <ReadingView
          slug={exercise.slug}
          passage={exercise.passage}
          questions={publicQuestions(exercise)}
          study={exercise.study}
        />
      ) : (
        <ExerciseRunner slug={exercise.slug} questions={publicQuestions(exercise)} />
      )}
    </>
  );
}
