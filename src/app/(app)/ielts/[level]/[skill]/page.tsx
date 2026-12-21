import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronLeft, Clock3, Headphones, ListChecks, Timer } from "lucide-react";

import { ReviewStatusBadge } from "@/components/content/review-status-badge";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  IELTS_SKILL_CONTENT,
  ieltsLessons,
  ieltsPractice,
  ieltsTests,
  ieltsTopics,
  partNumber,
} from "@/lib/content/ielts";
import { promptsFor } from "@/lib/content/prompts";
import { findIeltsLevel, IELTS_LEVELS, skillsForLevel, type IeltsLevel } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type Props = PageProps<"/ielts/[level]/[skill]">;

export function generateStaticParams() {
  return IELTS_LEVELS.flatMap((level) => skillsForLevel(level).map((s) => ({ level: level.slug, skill: s.slug })));
}

async function resolve(props: Props) {
  const params = await props.params;
  const level = findIeltsLevel(params.level);
  const skill = level && skillsForLevel(level).find((s) => s.slug === params.skill);
  return level && skill ? { level, skill } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const r = await resolve(props);
  return { title: r ? `${r.skill.title} · IELTS ${r.level.title}` : "Không tìm thấy" };
}

const linkCard = cn(
  "group flex h-full items-start gap-3 rounded-xl border bg-card p-4 transition-shadow hover:shadow-md",
  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
);

const Arrow = () => (
  <ArrowRight
    className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
    aria-hidden
  />
);

function NotYet({ level }: { level: IeltsLevel }) {
  return (
    <EmptyState
      title="Mục này đang được biên soạn"
      description={
        level.slug === "beginner"
          ? "Nội dung cấp Beginner được thêm theo từng đợt. Bạn có thể xem các kỹ năng khác trong lúc chờ."
          : `Cấp ${level.title} được biên soạn sau khi hoàn thành cấp Beginner.`
      }
      action={
        <Button asChild variant="outline">
          <Link href={`/ielts/${level.slug}`}>Về trang IELTS {level.title}</Link>
        </Button>
      }
    />
  );
}

export default async function IeltsSkillPage(props: Props) {
  const r = await resolve(props);
  if (!r) notFound();
  const { level, skill } = r;
  const content = IELTS_SKILL_CONTENT[skill.slug];

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={`/ielts/${level.slug}`}>
          <ChevronLeft aria-hidden /> IELTS {level.title}
        </Link>
      </Button>
      <PageHeader
        eyebrow={<Badge variant={level.tone}>IELTS {level.title}</Badge>}
        title={skill.title}
        description={skill.description}
      />
      {(skill.slug === "writing" || skill.slug === "speaking") && <Prompts level={level} skill={skill.slug} />}
      {content.kind === "lessons" && <Lessons level={level} skill={skill.slug} kind={content.lessonKind} />}
      {content.kind === "topics" && <Topics level={level} />}
      {content.kind === "practice" && <Practice level={level} skill={skill.slug} focus={content.focus} />}
    </div>
  );
}

function Lessons({
  level,
  skill,
  kind,
}: {
  level: IeltsLevel;
  skill: string;
  kind: Parameters<typeof ieltsLessons>[1];
}) {
  const lessons = ieltsLessons(level.slug, kind);
  if (!lessons.length) return <NotYet level={level} />;
  return (
    <ol className="grid gap-3 md:grid-cols-2">
      {lessons.map((l, i) => (
        <li key={l.slug}>
          <Link href={`/ielts/${level.slug}/${skill}/${l.slug}`} className={linkCard}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lavender-soft font-semibold text-lavender-ink">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p lang="en" className="text-lg font-semibold">
                {l.titleEn}
              </p>
              <p className="text-sm text-muted-foreground">{l.titleVi}</p>
              {l.summary && <p className="pt-1 text-sm leading-relaxed">{l.summary}</p>}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
                <ReviewStatusBadge status={l.meta.reviewStatus} />
                {l.estMinutes && (
                  <span className="flex items-center gap-1">
                    <Clock3 className="size-3.5" aria-hidden /> {l.estMinutes} phút
                  </span>
                )}
              </div>
            </div>
            <Arrow />
          </Link>
        </li>
      ))}
    </ol>
  );
}

const GROUP_LABEL: Record<string, string> = {
  vocabulary: "Từ vựng",
  collocation: "Collocation",
  phrasal_verb: "Phrasal verb",
  idiom: "Thành ngữ",
};

function Topics({ level }: { level: IeltsLevel }) {
  const topics = ieltsTopics(level.slug);
  if (!topics.length) return <NotYet level={level} />;
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {topics.map((t, i) => (
        <li key={t.topic.slug}>
          <Link href={`/ielts/${level.slug}/vocabulary/${t.topic.slug}`} className={linkCard}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sage-soft font-semibold text-sage-ink">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p lang="en" className="font-semibold">
                {t.topic.titleEn}
              </p>
              <p className="text-sm text-muted-foreground">{t.topic.titleVi}</p>
              <p className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant="sage">{t.count} mục</Badge>
                {t.lists.map((l) => (
                  <Badge key={l.group} variant="outline">
                    {GROUP_LABEL[l.group]} {l.items.length}
                  </Badge>
                ))}
              </p>
            </div>
            <Arrow />
          </Link>
        </li>
      ))}
    </ol>
  );
}

function Practice({ level, skill, focus }: { level: IeltsLevel; skill: string; focus: "reading" | "listening" }) {
  const tests = ieltsTests(level.slug, focus);
  const sets = ieltsPractice(level.slug, focus);
  if (!sets.length && !tests.length) return <NotYet level={level} />;
  const word = focus === "listening" ? "Part" : "Passage";
  const numbers = focus === "listening" ? [1, 2, 3, 4] : [1, 2, 3];
  const Icon = focus === "listening" ? Headphones : ListChecks;
  return (
    <div className="space-y-10">
      <section aria-labelledby="full-tests" className="space-y-3">
        <div>
          <h2 id="full-tests" className="text-xl font-semibold">
            Full test
          </h2>
          <p className="text-sm text-muted-foreground">
            {focus === "listening"
              ? "Đủ 4 part, 40 câu, một đồng hồ chung; chấm xong quy ra band."
              : "Đủ 3 passage, 40 câu, 60 phút; chấm xong quy ra band."}
          </p>
        </div>
        {tests.length ? (
          <ol className="grid gap-3 md:grid-cols-2">
            {tests.map((t) => (
              <li key={t.slug}>
                <Link href={`/ielts/${level.slug}/${skill}/${t.slug}`} className={linkCard}>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-butter-soft text-butter-ink">
                    <Timer className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p lang="en" className="text-lg font-semibold">
                      {t.title}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t.partFiles.length} {word.toLowerCase()} ·{" "}
                      {t.partFiles.reduce((n, e) => n + e.questions.length, 0)} câu · {t.timeLimitMin} phút
                    </p>
                    <div className="pt-1">
                      <ReviewStatusBadge status={t.meta.reviewStatus} />
                    </div>
                  </div>
                  <Arrow />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-xl border border-dashed bg-card/60 p-4 text-sm text-muted-foreground">
            Đề full test của cấp này đang được biên soạn.
          </p>
        )}
      </section>

      <section aria-labelledby="by-part" className="space-y-4">
        <div>
          <h2 id="by-part" className="text-xl font-semibold">
            Luyện từng {word.toLowerCase()}
          </h2>
          <p className="text-sm text-muted-foreground">
            Mỗi bài chỉ một {word.toLowerCase()}, để luyện riêng dạng bài của {word.toLowerCase()} đó.
          </p>
        </div>
        {numbers.map((n) => {
          const group = sets.filter((e) => partNumber(e) === n);
          return (
            <div key={n} className="space-y-2">
              <h3 className="font-semibold">
                {word} {n}
              </h3>
              {group.length ? (
                <ol className="grid gap-3 md:grid-cols-2">
                  {group.map((e) => (
                    <li key={e.slug}>
                      <Link href={`/ielts/${level.slug}/${skill}/${e.slug}`} className={linkCard}>
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-soft text-sky-ink">
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p lang="en" className="text-lg font-semibold">
                            {e.title}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {e.passage && `${e.passage.paragraphs.length} đoạn · `}
                            {e.questions.length} câu
                            {e.timeLimitMin && ` · ${e.timeLimitMin} phút`}
                            {e.resolvedTopic && ` · ${e.resolvedTopic.titleVi}`}
                          </p>
                          <div className="pt-1">
                            <ReviewStatusBadge status={e.meta.reviewStatus} />
                          </div>
                        </div>
                        <Arrow />
                      </Link>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="rounded-xl border border-dashed bg-card/60 p-4 text-sm text-muted-foreground">
                  Bài luyện {word} {n} đang được biên soạn.
                </p>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}

function Prompts({ level, skill }: { level: IeltsLevel; skill: "writing" | "speaking" }) {
  const prompts = promptsFor(level.slug, skill);
  if (!prompts.length) return null;
  return (
    <section aria-labelledby="ai-practice" className="space-y-3">
      <div>
        <h2 id="ai-practice" className="text-xl font-semibold">
          Luyện đề và nhờ AI chữa bài
        </h2>
        <p className="text-sm text-muted-foreground">
          Chọn một đề, làm bài, AI trả band ước lượng và sửa lỗi bằng tiếng Việt. Cần đăng nhập.
        </p>
      </div>
      <ol className="grid gap-3 md:grid-cols-2">
        {prompts.map((p) => (
          <li key={p.slug}>
            <Link href={`/ielts/${level.slug}/${skill}/${p.slug}`} className={linkCard}>
              <div className="min-w-0 flex-1 space-y-1">
                <p lang="en" className="text-lg font-semibold">
                  {p.title}
                </p>
                <p className="text-sm text-muted-foreground">
                  {p.task.replace("task", "Task ").replace("part", "Part ")} · {p.target.min}–{p.target.max} từ
                </p>
                <ReviewStatusBadge status={p.meta.reviewStatus} />
              </div>
              <Arrow />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
