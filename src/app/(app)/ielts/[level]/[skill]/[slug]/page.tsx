import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, Clock3, Layers, List } from "lucide-react";

import { BlockRenderer } from "@/components/content/block-renderer";
import { Callout } from "@/components/content/callout";
import { ContentProvenance } from "@/components/content/review-status-badge";
import { ExerciseRunner } from "@/components/exercise/exercise-runner";
import { LessonProgressButton } from "@/components/foundation/lesson-progress";
import { ListeningView } from "@/components/ielts/listening-view";
import { ReadingView } from "@/components/ielts/reading-view";
import { TestPage } from "@/components/exam/test-page";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FlashcardDeck } from "@/components/vocab/flashcard-deck";
import { WordCard } from "@/components/vocab/word-card";
import { wordAnchor } from "@/lib/anchors";
import {
  IELTS_SKILL_CONTENT,
  ieltsLessonQuizzes,
  ieltsLessons,
  ieltsPractice,
  ieltsTests,
  ieltsTopics,
  STRATEGY_KIND,
  strategyPractice,
  type IeltsTest,
  type IeltsTopic,
} from "@/lib/content/ielts";
import { publicQuestions } from "@/lib/content/repository";
import { findPrompt, promptsFor } from "@/lib/content/prompts";
import { PromptView } from "@/components/ai/prompt-view";
import { findTest } from "@/lib/content/tests";
import { getLessonStatus } from "@/lib/learning/progress";
import { flashcardFromItem } from "@/lib/learning/vocab";
import { findIeltsLevel, IELTS_LEVELS, skillsForLevel, type IeltsLevel, type SectionDef } from "@/lib/navigation";

type Props = PageProps<"/ielts/[level]/[skill]/[slug]">;

export function generateStaticParams() {
  return IELTS_LEVELS.flatMap((level) =>
    skillsForLevel(level).flatMap((skill) => {
      const c = IELTS_SKILL_CONTENT[skill.slug];
      const slugs =
        c.kind === "lessons"
          ? [
              ...ieltsLessons(level.slug, c.lessonKind).map((l) => l.slug),
              ...(skill.slug === "writing" || skill.slug === "speaking" ? promptsFor(level.slug, skill.slug).map((p) => p.slug) : []),
            ]
          : c.kind === "topics"
            ? ieltsTopics(level.slug).map((t) => t.topic.slug)
            : [...ieltsLessons(level.slug, STRATEGY_KIND[c.focus]), ...ieltsPractice(level.slug, c.focus), ...ieltsTests(level.slug, c.focus)].map((e) => e.slug);
      return slugs.map((slug) => ({ level: level.slug, skill: skill.slug, slug }));
    }),
  );
}

type Lesson = ReturnType<typeof ieltsLessons>[number];
type Practice = ReturnType<typeof ieltsPractice>[number];
type Resolved = { level: IeltsLevel; skill: SectionDef } & (
  | { kind: "lesson"; lesson: Lesson; siblings: Lesson[] }
  | { kind: "topic"; topic: IeltsTopic }
  | { kind: "practice"; exercise: Practice }
  | { kind: "test"; test: IeltsTest }
  | { kind: "prompt"; prompt: NonNullable<ReturnType<typeof findPrompt>> }
);

async function resolve(props: Props): Promise<Resolved | null> {
  const params = await props.params;
  const level = findIeltsLevel(params.level);
  const skill = level && skillsForLevel(level).find((s) => s.slug === params.skill);
  if (!level || !skill) return null;
  const c = IELTS_SKILL_CONTENT[skill.slug];
  if (c.kind === "lessons") {
    const siblings = ieltsLessons(level.slug, c.lessonKind);
    const lesson = siblings.find((l) => l.slug === params.slug);
    const prompt = findPrompt(params.slug);
    if (!lesson && prompt && prompt.level === level.slug && prompt.skill === skill.slug) return { level, skill, kind: "prompt", prompt };
    return lesson ? { level, skill, kind: "lesson", lesson, siblings } : null;
  }
  if (c.kind === "topics") {
    const topic = ieltsTopics(level.slug).find((t) => t.topic.slug === params.slug);
    return topic ? { level, skill, kind: "topic", topic } : null;
  }
  const strategies = ieltsLessons(level.slug, STRATEGY_KIND[c.focus]);
  const strategy = strategies.find((l) => l.slug === params.slug);
  if (strategy) return { level, skill, kind: "lesson", lesson: strategy, siblings: strategies };
  const exercise = ieltsPractice(level.slug, c.focus).find((e) => e.slug === params.slug);
  if (exercise) return { level, skill, kind: "practice", exercise };
  const test = ieltsTests(level.slug, c.focus).find((t) => t.slug === params.slug);
  return test ? { level, skill, kind: "test", test } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const r = await resolve(props);
  if (!r) return { title: "Không tìm thấy" };
  const where = `IELTS ${r.level.title}`;
  if (r.kind === "lesson") return { title: `${r.lesson.titleEn} · ${where}`, description: r.lesson.summary };
  if (r.kind === "topic") return { title: `Từ vựng: ${r.topic.topic.titleEn} · ${where}` };
  if (r.kind === "test") return { title: `${r.test.title} · ${where}` };
  if (r.kind === "prompt") return { title: `${r.prompt.title} · ${where}` };
  return { title: `${r.exercise.title} · ${where}` };
}

export default async function IeltsItemPage(props: Props) {
  const r = await resolve(props);
  if (!r) notFound();
  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={`/ielts/${r.level.slug}/${r.skill.slug}`}>
          <ChevronLeft aria-hidden /> {r.skill.title} · IELTS {r.level.title}
        </Link>
      </Button>
      {r.kind === "lesson" && <LessonView r={r} />}
      {r.kind === "topic" && <TopicView r={r} />}
      {r.kind === "practice" && <PracticeView r={r} />}
      {r.kind === "test" && <FullTestView r={r} />}
      {r.kind === "prompt" && <PromptView prompt={r.prompt} levelLabel={`IELTS ${r.level.title}`} tone={r.level.tone} />}
    </div>
  );
}

async function LessonStatus({ slug }: { slug: string }) {
  const status = await getLessonStatus(slug);
  return <LessonProgressButton slug={slug} initial={status} />;
}

function LessonView({ r }: { r: Extract<Resolved, { kind: "lesson" }> }) {
  const { lesson, siblings, level, skill } = r;
  const i = siblings.findIndex((l) => l.slug === lesson.slug);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];
  const quizzes = ieltsLessonQuizzes(lesson.slug);
  const practice = strategyPractice(lesson);
  const href = (slug: string) => `/ielts/${level.slug}/${skill.slug}/${slug}`;

  return (
    <>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={level.tone}>IELTS {level.title}</Badge>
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

      {quizzes.map((q) => (
        <section key={q.slug} aria-labelledby={`quiz-${q.slug}`} className="space-y-4">
          <div>
            <h2 id={`quiz-${q.slug}`} className="text-xl font-semibold">
              Bài kiểm tra cuối bài: {q.title}
            </h2>
            {q.instructions && <p className="text-muted-foreground">{q.instructions}</p>}
          </div>
          <ExerciseRunner slug={q.slug} questions={publicQuestions(q)} />
        </section>
      ))}

      {practice.length > 0 && (
        <section aria-labelledby="apply" className="space-y-3">
          <h2 id="apply" className="text-xl font-semibold">
            Áp dụng vào bài luyện
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {practice.map((e) => (
              <li key={e.slug}>
                <Button asChild variant="outline" className="h-auto w-full justify-between py-3 text-left whitespace-normal">
                  <Link href={href(e.slug)}>
                    <span lang="en">{e.title}</span>
                    <ArrowRight aria-hidden />
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Tiến độ" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-5">
        <Suspense fallback={<Skeleton className="h-10 w-56" />}>
          <LessonStatus slug={lesson.slug} />
        </Suspense>
      </section>

      <nav aria-label="Bài trước và bài sau" className="grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Button asChild variant="outline" className="h-auto justify-start py-3 whitespace-normal">
            <Link href={href(prev.slug)}>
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
            <Link href={href(next.slug)}>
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

const GROUP_TITLE: Record<string, string> = {
  vocabulary: "Từ vựng",
  collocation: "Collocation",
  phrasal_verb: "Phrasal verb",
  idiom: "Thành ngữ",
};

function GroupSection({
  list,
  idPrefix = "",
}: {
  list: IeltsTopic["lists"][number];
  idPrefix?: string;
}) {
  return (
    <section aria-labelledby={`${idPrefix}group-${list.group}`} className="space-y-4">
      <h2 id={`${idPrefix}group-${list.group}`} className="text-xl font-semibold">
        {GROUP_TITLE[list.group]} ({list.items.length})
      </h2>
      <ul className="space-y-5">
        {list.items.map((item) => (
          <li key={item.headword} id={idPrefix ? undefined : wordAnchor(item.headword)} className="scroll-mt-24">
            <WordCard item={item} program="ielts" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function TopicView({ r }: { r: Extract<Resolved, { kind: "topic" }> }) {
  const { topic, level } = r;
  const items = topic.lists.flatMap((l) => l.items);
  const practice = ieltsPractice(level.slug, "reading")
    .concat(ieltsPractice(level.slug, "listening"))
    .filter((e) => e.resolvedTopic?.slug === topic.topic.slug);
  return (
    <>
      <PageHeader
        eyebrow={<Badge variant={level.tone}>IELTS {level.title} · Từ vựng</Badge>}
        title={topic.topic.titleEn}
        description={`${topic.topic.titleVi} · ${items.length} mục. Xem từng từ, hoặc học bằng flashcard để xếp lịch ôn.`}
      />
      {practice.length > 0 && (
        <Callout tone="tip" title="Dùng từ vựng trong bài thi">
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            {practice.map((e) => (
              <Link
                key={e.slug}
                href={`/ielts/${level.slug}/${e.focus}/${e.slug}`}
                className="font-medium underline underline-offset-4"
              >
                {e.focus === "reading" ? "Reading" : "Listening"}: {e.title}
              </Link>
            ))}
          </span>
        </Callout>
      )}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="all">
            <List aria-hidden /> Tất cả ({items.length})
          </TabsTrigger>
          {topic.lists.map((list) => (
            <TabsTrigger key={list.group} value={list.group}>
              {GROUP_TITLE[list.group]} ({list.items.length})
            </TabsTrigger>
          ))}
          <TabsTrigger value="cards">
            <Layers aria-hidden /> Flashcard
          </TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="space-y-8">
          <nav aria-label="Danh sách từ" className="flex flex-wrap gap-2">
            {items.map((item) => (
              <a
                key={`${item.type}-${item.headword}`}
                href={`#${wordAnchor(item.headword)}`}
                lang="en"
                className="rounded-full border bg-card px-3 py-1 text-sm hover:bg-accent"
              >
                {item.headword}
              </a>
            ))}
          </nav>
          {topic.lists.map((list) => (
            <GroupSection key={list.group} list={list} />
          ))}
        </TabsContent>
        {topic.lists.map((list) => (
          <TabsContent key={list.group} value={list.group} className="space-y-8">
            <GroupSection list={list} idPrefix="tab-" />
          </TabsContent>
        ))}
        <TabsContent value="cards" className="mx-auto max-w-3xl">
          <FlashcardDeck items={items.map((i) => flashcardFromItem(i, "ielts"))} />
        </TabsContent>
      </Tabs>
    </>
  );
}

function PracticeView({ r }: { r: Extract<Resolved, { kind: "practice" }> }) {
  const { exercise, level } = r;
  const questions = publicQuestions(exercise);
  return (
    <>
      <PageHeader
        eyebrow={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={level.tone}>IELTS {level.title}</Badge>
            {exercise.listening && <Badge variant="sky">Section {exercise.listening.section}</Badge>}
            <span>{exercise.questions.length} câu</span>
            {exercise.timeLimitMin && <span>· gợi ý {exercise.timeLimitMin} phút</span>}
          </span>
        }
        title={exercise.title}
        description={exercise.instructions}
      />
      <ContentProvenance meta={exercise.meta} />
      {exercise.passage && (
        <ReadingView
          slug={exercise.slug}
          passage={exercise.passage}
          questions={questions}
          timeLimitMin={exercise.timeLimitMin}
          study={exercise.study}
        />
      )}
      {exercise.listening && (
        <ListeningView
          slug={exercise.slug}
          listening={exercise.listening}
          questions={questions}
          study={exercise.study}
        />
      )}
    </>
  );
}

function FullTestView({ r }: { r: Extract<Resolved, { kind: "test" }> }) {
  return <TestPage test={findTest(r.test.slug)!} levelLabel={`IELTS ${r.level.title}`} />;
}
