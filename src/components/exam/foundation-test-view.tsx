"use client";

import { usePathname } from "next/navigation";
import { useRef } from "react";

import { isAnswered, QuestionCard } from "@/components/exercise/exercise-runner";
import { ListeningPlayer } from "@/components/ielts/listening-view";
import type { EvidenceHandle } from "@/components/ielts/reading-view";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicQuestion } from "@/lib/content/repository";
import type { Listening, Passage } from "@/lib/content/schema";

import { ExamClock, ExamNavigator, ExamResult, ExamSubmitBar, FlagButton, OfflineNotice } from "./exam-parts";
import { useExam, useIsClient } from "./use-exam";

export interface TestSection {
  slug: string;
  title: string;
  instructions?: string;
  passage?: Passage;
  listening?: Listening;
  questions: PublicQuestion[];
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/**
 * A Foundation periodic test on one page, laid out like the paper: numbered
 * sections, questions 1–N, a clock that submits when time is up, a question
 * map with flags, and the work kept in the browser until it is sent.
 */
export function FoundationTestView(props: { slug: string; sections: TestSection[]; timeLimitMin: number }) {
  return useIsClient() ? <Sitting {...props} /> : <Skeleton className="h-[32rem] w-full rounded-xl" />;
}

function Sitting({ slug, sections, timeLimitMin }: { slug: string; sections: TestSection[]; timeLimitMin: number }) {
  const pathname = usePathname();
  const exam = useExam(
    slug,
    sections.flatMap((s) => s.questions),
  );
  const graded = !!exam.graded;
  const players = useRef(new Map<string, EvidenceHandle>());
  const starts = sections.map((_, i) => 1 + sections.slice(0, i).reduce((n, s) => n + s.questions.length, 0));
  const submit = () => {
    exam.submit();
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 300);
  };
  const jump = (key: string) =>
    document.getElementById(`exam-${key}`)?.scrollIntoView({ behavior: "smooth", block: "center" });

  const navItems = sections.flatMap((s, si) =>
    s.questions.map((q, qi) => ({
      key: q.key,
      n: starts[si] + qi,
      answered: isAnswered(q, exam.responses[q.key]),
      flagged: exam.flags.includes(q.key),
      correct: exam.graded?.get(q.key)?.correct,
    })),
  );

  return (
    <div className="space-y-4">
      <ExamResult exam={exam} loginHref={`/login?next=${encodeURIComponent(pathname)}`} />
      <OfflineNotice waiting={exam.waiting} restored={exam.restored && !graded} />

      <div className="sticky top-16 z-20 flex items-center justify-between gap-3 rounded-xl border bg-card/95 p-3 backdrop-blur">
        <ExamClock endsAt={exam.startedAt + timeLimitMin * 60_000} stopped={graded} onTimeUp={submit} />
        <span className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          Đã làm {exam.answered}/{exam.questions.length}
          {exam.flags.length > 0 && ` · ${exam.flags.length} đánh dấu`}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start">
        <div className="min-w-0 space-y-8">
          {sections.map((s, si) => (
            <section key={s.slug} aria-labelledby={`section-${s.slug}`} className="space-y-4">
              <div className="space-y-1">
                <h2 id={`section-${s.slug}`} className="text-lg font-semibold">
                  {ROMAN[si]}. {s.title}
                </h2>
                {s.instructions && <p className="text-sm text-muted-foreground">{s.instructions}</p>}
              </div>
              {s.passage && (
                <article lang="en" data-highlightable className="space-y-3 rounded-xl border bg-card p-5">
                  {s.passage.title && <h3 className="font-serif text-xl font-semibold">{s.passage.title}</h3>}
                  {s.passage.paragraphs.map((p) => (
                    <p key={p.label} className="leading-relaxed">
                      {/* Questions refer to "paragraph B", explanations to "Đoạn B". */}
                      <span className="mr-2 font-semibold text-sky-ink">{p.label}</span>
                      {p.text}
                    </p>
                  ))}
                </article>
              )}
              {s.listening && (
                <ListeningPlayer
                  inline
                  listening={s.listening}
                  graded={graded}
                  ref={(h) => {
                    if (h) players.current.set(s.slug, h);
                    else players.current.delete(s.slug);
                  }}
                />
              )}
              <ol className="space-y-4">
                {s.questions.map((q, qi) => {
                  const n = starts[si] + qi;
                  return (
                    <li key={q.key} id={`exam-${q.key}`} className="scroll-mt-28 space-y-2">
                      {!graded && (
                        <div className="flex justify-end">
                          <FlagButton
                            n={n}
                            flagged={exam.flags.includes(q.key)}
                            onToggle={() => exam.toggleFlag(q.key)}
                          />
                        </div>
                      )}
                      <QuestionCard
                        index={n}
                        question={q}
                        value={exam.responses[q.key] ?? ""}
                        onChange={(v) => exam.set(q.key, v)}
                        graded={exam.graded?.get(q.key) ?? null}
                        onShowEvidence={s.listening ? (e) => players.current.get(s.slug)?.show(e) : undefined}
                        evidenceLabel={s.listening ? "Nghe lại đoạn này" : "Xem trong bài"}
                      />
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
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
              players.current.forEach((p) => p.clear());
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>

        <aside className="rounded-xl border bg-card p-4 lg:sticky lg:top-36">
          <ExamNavigator items={navItems} onJump={jump} />
        </aside>
      </div>
    </div>
  );
}
