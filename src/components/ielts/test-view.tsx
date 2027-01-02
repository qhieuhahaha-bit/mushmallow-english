"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { ExamClock, ExamNavigator, ExamResult, ExamSubmitBar, OfflineNotice } from "@/components/exam/exam-parts";
import { useExam, useIsClient } from "@/components/exam/use-exam";
import { isAnswered } from "@/components/exercise/exercise-runner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicQuestion } from "@/lib/content/repository";
import type { Listening, Passage, StudyNotes as Notes } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

import { ListeningPlayer } from "./listening-view";
import { PaperBody } from "./practice";
import { type EvidenceHandle, PassagePanel, SIDE_PANEL_UNDER_BAR } from "./reading-view";
import { StudyNotes } from "./study-notes";

export interface TestPart {
  slug: string;
  number: number;
  title: string;
  questions: PublicQuestion[];
  passage?: Passage;
  listening?: Listening;
  study?: Notes;
}

const word = (p: TestPart) => (p.listening ? "Part" : "Passage");
const partName = (p: TestPart) => `${p.listening ? "Listening " : ""}${word(p)} ${p.number}`;

/**
 * An IELTS test in one sitting: Listening parts, Reading passages, or a mini
 * mock with both. One clock (time up submits), questions numbered across the
 * parts, flags for review, and the work kept in the browser until it is sent.
 */
export function TestView(props: { slug: string; parts: TestPart[]; timeLimitMin: number }) {
  // The sitting is restored from this browser's storage, so it renders on the client only.
  return useIsClient() ? <TestSitting {...props} /> : <Skeleton className="h-[32rem] w-full rounded-xl" />;
}

function TestSitting({ slug, parts, timeLimitMin }: { slug: string; parts: TestPart[]; timeLimitMin: number }) {
  const pathname = usePathname();
  const [active, setActive] = useState(0);
  const panel = useRef<EvidenceHandle>(null);
  const paperTop = useRef<HTMLDivElement>(null);
  const exam = useExam(
    slug,
    parts.flatMap((p) => p.questions),
  );
  const graded = !!exam.graded;

  const starts = parts.map((_, i) => 1 + parts.slice(0, i).reduce((n, p) => n + p.questions.length, 0));
  const part = parts[active];
  const end = starts[active] + part.questions.length - 1;
  const evidenceLabel = part.listening ? "Nghe lại đoạn này" : "Xem trong bài";

  const go = (i: number, focusKey?: string) => {
    panel.current?.clear();
    setActive(i);
    window.setTimeout(() => {
      const target = focusKey ? document.getElementById(`paper-${focusKey}`) : paperTop.current;
      target?.scrollIntoView({ behavior: "smooth", block: focusKey ? "center" : "start" });
    }, 30);
  };
  const countIn = (p: TestPart) =>
    exam.graded
      ? `${p.questions.filter((q) => exam.graded!.get(q.key)?.correct).length} đúng`
      : `${p.questions.filter((q) => isAnswered(q, exam.responses[q.key])).length}/${p.questions.length}`;
  const submit = () => {
    exam.submit();
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 300);
  };

  return (
    <div className="space-y-4">
      <ExamResult exam={exam} loginHref={`/login?next=${encodeURIComponent(pathname)}`} />
      <OfflineNotice waiting={exam.waiting} restored={exam.restored && !graded} />

      <div
        ref={paperTop}
        className="sticky top-16 z-20 flex scroll-mt-20 flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/95 p-3 backdrop-blur"
      >
        <div role="tablist" aria-label="Các phần của đề" className="flex flex-wrap gap-2">
          {parts.map((p, i) => (
            <button
              key={p.slug}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => go(i)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                i === active ? "border-sky bg-sky-soft text-sky-ink" : "bg-card hover:bg-accent",
              )}
            >
              <span className="block font-semibold">{partName(p)}</span>
              <span className="block text-xs text-muted-foreground tabular-nums">
                Câu {starts[i]}–{starts[i] + p.questions.length - 1} · {countIn(p)}
              </span>
            </button>
          ))}
        </div>
        <ExamClock endsAt={exam.startedAt + timeLimitMin * 60_000} stopped={graded} onTimeUp={submit} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start" role="tabpanel" aria-label={partName(part)}>
        {part.passage && (
          <PassagePanel key={part.slug} ref={panel} passage={part.passage} className={SIDE_PANEL_UNDER_BAR} />
        )}
        {part.listening && (
          <ListeningPlayer
            key={part.slug}
            ref={panel}
            listening={part.listening}
            graded={graded}
            className={SIDE_PANEL_UNDER_BAR}
          />
        )}
        <section aria-labelledby="question-paper" className="min-w-0 space-y-4 rounded-xl border bg-card p-5">
          <h2 id="question-paper" className="font-semibold">
            {partName(part)} · Questions {starts[active]}–{end}
          </h2>
          <PaperBody
            practice={exam}
            questions={part.questions}
            start={starts[active]}
            onShowEvidence={(e) => panel.current?.show(e)}
            evidenceLabel={evidenceLabel}
            flags={exam.flags}
            onFlag={exam.toggleFlag}
          />
          <div className="flex justify-between gap-2">
            {active > 0 ? (
              <Button variant="outline" size="sm" onClick={() => go(active - 1)}>
                <ChevronLeft aria-hidden /> {partName(parts[active - 1])}
              </Button>
            ) : (
              <span />
            )}
            {active < parts.length - 1 && (
              <Button variant="outline" size="sm" onClick={() => go(active + 1)}>
                {partName(parts[active + 1])} <ChevronRight aria-hidden />
              </Button>
            )}
          </div>
          <ExamNavigator
            items={parts.flatMap((p, pi) =>
              p.questions.map((q, qi) => ({
                key: q.key,
                n: starts[pi] + qi,
                answered: isAnswered(q, exam.responses[q.key]),
                flagged: exam.flags.includes(q.key),
                correct: exam.graded?.get(q.key)?.correct,
              })),
            )}
            onJump={(key) =>
              go(
                parts.findIndex((p) => p.questions.some((q) => q.key === key)),
                key,
              )
            }
          />
          <ExamSubmitBar
            total={exam.questions.length}
            answered={exam.answered}
            flagged={exam.flags.length}
            pending={exam.pending}
            graded={graded}
            correct={exam.result?.ok ? exam.result.results.filter((r) => r.correct).length : 0}
            onSubmit={submit}
            onRetry={() => {
              exam.retry();
              panel.current?.clear();
              go(0);
            }}
          />
        </section>
      </div>
      {part.study && (
        <StudyNotes
          key={part.slug}
          notes={part.study}
          graded={graded}
          onShow={(e) => panel.current?.show(e)}
          showLabel={part.listening ? "Nghe đoạn này" : "Xem trong bài"}
        />
      )}
    </div>
  );
}
