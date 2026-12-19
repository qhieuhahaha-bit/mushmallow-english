import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronLeft, Clock3, ListChecks } from "lucide-react";

import { ReviewStatusBadge } from "@/components/content/review-status-badge";
import { PageHeader } from "@/components/page-header";
import { TestTypeGrid } from "@/components/exam/test-list";
import { GameCard } from "@/components/games/game-card";
import { GAMES } from "@/lib/games/types";
import { FOUNDATION_TEST_TYPES, testsForLevel } from "@/lib/content/tests";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WordFamilyTable } from "@/components/vocab/word-family-table";
import {
  exercisesFor,
  familiesFor,
  lessonsFor,
  SECTION_GROUP,
  SECTION_LESSON_KIND,
  unitsOf,
  wordListsFor,
} from "@/lib/content/repository";
import { wordAnchor } from "@/lib/anchors";
import { findSection, FOCUS_LABEL, parseGrade, sectionKind } from "@/lib/foundation";
import { FOUNDATION_SECTIONS, GRADES, type Grade } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return GRADES.flatMap((grade) => FOUNDATION_SECTIONS.map((s) => ({ grade: String(grade), section: s.slug })));
}

async function resolve(props: PageProps<"/foundation/[grade]/[section]">) {
  const params = await props.params;
  const grade = parseGrade(params.grade);
  const section = findSection(params.section);
  return grade && section ? { grade, section } : null;
}

export async function generateMetadata(props: PageProps<"/foundation/[grade]/[section]">): Promise<Metadata> {
  const r = await resolve(props);
  return { title: r ? `${r.section.title} · Lớp ${r.grade}` : "Không tìm thấy" };
}

const linkCard = cn(
  "group flex h-full items-start gap-3 rounded-xl border bg-card p-4 transition-shadow hover:shadow-md",
  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
);

function NotYet({ grade }: { grade: Grade }) {
  return (
    <EmptyState
      title="Mục này đang được biên soạn"
      description={
        grade <= 7
          ? `Nội dung lớp ${grade} được thêm theo từng đợt. Bạn có thể xem các mục khác trong lúc chờ.`
          : `Lớp ${grade} được biên soạn sau khi hoàn thành lớp 7.`
      }
      action={
        <Button asChild variant="outline">
          <Link href={`/foundation/${grade}`}>Về trang lớp {grade}</Link>
        </Button>
      }
    />
  );
}

function LessonList({ grade, section }: { grade: Grade; section: string }) {
  const lessons = lessonsFor(grade, SECTION_LESSON_KIND[section]);
  if (!lessons.length) return <NotYet grade={grade} />;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {lessons.map((l) => (
        <li key={l.slug}>
          <Link href={`/foundation/${grade}/${section}/${l.slug}`} className={linkCard}>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {l.resolvedTopic?.unit ? (
                  <Badge variant="butter">Unit {l.resolvedTopic.unit}</Badge>
                ) : (
                  <Badge variant="muted">Dùng chung</Badge>
                )}
                {l.estMinutes && (
                  <span className="flex items-center gap-1">
                    <Clock3 className="size-3.5" aria-hidden /> {l.estMinutes} phút
                  </span>
                )}
              </div>
              <p lang="en" className="text-lg font-semibold">
                {l.titleEn}
              </p>
              <p className="text-sm text-muted-foreground">{l.titleVi}</p>
              {l.summary && <p className="pt-1 text-sm leading-relaxed">{l.summary}</p>}
              <div className="pt-1">
                <ReviewStatusBadge status={l.meta.reviewStatus} />
              </div>
            </div>
            <ArrowRight
              className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function WordListUnits({ grade, section }: { grade: Grade; section: string }) {
  const lists = wordListsFor(grade, SECTION_GROUP[section]);
  const units = unitsOf(grade);
  if (!lists.length) return <NotYet grade={grade} />;
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {units.map((u) => {
        const list = lists.find((f) => f.resolvedTopic?.slug === u.slug);
        const body = (
          <>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-butter-soft font-semibold text-butter-ink">
              {u.number}
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p lang="en" className="font-semibold">
                {u.titleEn}
              </p>
              <p className="text-sm text-muted-foreground">{u.titleVi}</p>
              <p className="pt-1 text-sm">
                {list ? (
                  <Badge variant="sage">{list.items.length} mục</Badge>
                ) : (
                  <Badge variant="muted">Đang biên soạn</Badge>
                )}
              </p>
            </div>
          </>
        );
        return (
          <li key={u.slug}>
            {list ? (
              <Link href={`/foundation/${grade}/${section}/${u.slug}`} className={linkCard}>
                {body}
              </Link>
            ) : (
              <div className="flex h-full items-start gap-3 rounded-xl border border-dashed p-4 opacity-80">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Families({ grade }: { grade: Grade }) {
  const families = familiesFor(grade);
  if (!families.length) return <NotYet grade={grade} />;
  return (
    <div className="space-y-6">
      <nav aria-label="Danh sách họ từ" className="flex flex-wrap gap-2">
        {families.map(({ root }) => (
          <a
            key={root.headword}
            href={`#${wordAnchor(root.headword, "family")}`}
            lang="en"
            className="rounded-full border bg-card px-3 py-1 text-sm hover:bg-accent"
          >
            {root.headword}
          </a>
        ))}
      </nav>
      {families.map(({ root, unit }) => (
        <section key={root.headword} id={wordAnchor(root.headword, "family")} className="scroll-mt-24 space-y-2">
          <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
            <span lang="en">{root.headword}</span>
            {unit && (
              <Link
                href={`/foundation/${grade}/vocabulary/${unit.slug}#${wordAnchor(root.headword)}`}
                className="text-sm font-normal text-sky-ink hover:underline"
              >
                Unit {unit.number}: xem thẻ từ
              </Link>
            )}
          </h2>
          <WordFamilyTable
            root={root.headword}
            rootPos={root.pos}
            rootIpa={root.ipa.uk}
            rootMeaning={root.meaningVi}
            family={root.family}
          />
        </section>
      ))}
    </div>
  );
}

function ExerciseList({ grade }: { grade: Grade }) {
  const exercises = exercisesFor(grade);
  if (!exercises.length) return <NotYet grade={grade} />;
  const units = unitsOf(grade);
  const groups = units
    .map((u) => ({ unit: u, items: exercises.filter((e) => e.resolvedTopic?.slug === u.slug) }))
    .filter((g) => g.items.length);
  const loose = exercises.filter((e) => !e.resolvedTopic?.unit);
  if (loose.length)
    groups.push({ unit: { number: 0, slug: "other", titleEn: "General", titleVi: "Dùng chung" }, items: loose });

  return (
    <div className="space-y-8">
      {groups.map(({ unit, items }) => (
        <section key={unit.slug} aria-labelledby={`unit-${unit.slug}`} className="space-y-3">
          <h2 id={`unit-${unit.slug}`} className="text-lg font-semibold">
            {unit.number ? `Unit ${unit.number}: ` : ""}
            <span lang="en">{unit.titleEn}</span>{" "}
            <span className="font-normal text-muted-foreground">({unit.titleVi})</span>
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {items.map((e) => (
              <li key={e.slug}>
                <Link href={`/foundation/${grade}/exercises/${e.slug}`} className={linkCard}>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sage-soft text-sage-ink">
                    <ListChecks className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold">{e.title}</p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="lavender">{FOCUS_LABEL[e.focus]}</Badge>
                      <Badge variant="muted">{e.questions.length} câu</Badge>
                    </div>
                  </div>
                  <ArrowRight
                    className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default async function SectionPage(props: PageProps<"/foundation/[grade]/[section]">) {
  const r = await resolve(props);
  if (!r) notFound();
  const { grade, section } = r;
  const kind = sectionKind(section.slug);

  return (
    <div className="space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={`/foundation/${grade}`}>
          <ChevronLeft aria-hidden /> Lớp {grade}
        </Link>
      </Button>
      <PageHeader
        eyebrow={`English Foundation · Lớp ${grade}`}
        title={section.title}
        description={section.description}
      />
      {kind === "lessons" && <LessonList grade={grade} section={section.slug} />}
      {kind === "words" && <WordListUnits grade={grade} section={section.slug} />}
      {kind === "families" && <Families grade={grade} />}
      {kind === "exercises" && <ExerciseList grade={grade} />}
      {section.slug === "tests" && <TestTypeGrid types={FOUNDATION_TEST_TYPES} tests={testsForLevel(`g${grade}`)} />}
      {section.slug === "games" && (
        <ul className="grid gap-3 md:grid-cols-2">
          {GAMES.map((g) => (
            <li key={g.slug}>
              <GameCard game={g} href={`/games/${g.slug}?source=g${grade}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
