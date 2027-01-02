"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { LayoutGrid } from "lucide-react";

import { isAnswered, QuestionCard } from "@/components/exercise/exercise-runner";
import { ListeningPlayer } from "@/components/ielts/listening-view";
import { type EvidenceHandle, PassagePanel, SIDE_PANEL_UNDER_BAR } from "@/components/ielts/reading-view";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicQuestion } from "@/lib/content/repository";
import type { Listening, Passage } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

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

/** On a wide screen the text or recording stays on the left while its questions scroll on the right. */
const TEXT_BESIDE_QUESTIONS = "lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/**
 * A Foundation periodic test on one page, laid out like the paper: numbered
 * sections with each text beside its questions, questions 1–N, a clock that
 * submits when time is up, a question map with flags, and the work kept in the browser until it is sent.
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
  const panels = useRef(new Map<string, EvidenceHandle>());
  const keepPanel = (slug: string, handle: EvidenceHandle | null) => {
    if (handle) panels.current.set(slug, handle);
    else panels.current.delete(slug);
  };
  const [mapOpen, setMapOpen] = useState(false);
  const starts = sections.map((_, i) => 1 + sections.slice(0, i).reduce((n, s) => n + s.questions.length, 0));
  const submit = () => {
    exam.submit();
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 300);
  };
  const jump = (key: string) => {
    setMapOpen(false);
    document.getElementById(`exam-${key}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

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

      <div className="sticky top-16 z-20 rounded-xl border bg-card/95 p-3 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <ExamClock endsAt={exam.startedAt + timeLimitMin * 60_000} stopped={graded} onTimeUp={submit} />
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
              Đã làm {exam.answered}/{exam.questions.length}
              {exam.flags.length > 0 && ` · ${exam.flags.length} đánh dấu`}
            </span>
            <Button
              variant="outline"
              size="sm"
              aria-expanded={mapOpen}
              aria-controls="exam-map"
              onClick={() => setMapOpen(!mapOpen)}
            >
              <LayoutGrid aria-hidden /> Bảng câu hỏi
            </Button>
          </div>
        </div>
        <div id="exam-map" hidden={!mapOpen} className="mt-3 max-h-[50dvh] overflow-y-auto border-t pt-3">
          <ExamNavigator items={navItems} onJump={jump} />
        </div>
      </div>

      <div className="min-w-0 space-y-8">
        {sections.map((s, si) => (
          <section key={s.slug} aria-labelledby={`section-${s.slug}`} className="space-y-4">
            <div className="space-y-1">
              <h2 id={`section-${s.slug}`} className="text-lg font-semibold">
                {ROMAN[si]}. {s.title}
              </h2>
              {s.instructions && <p className="text-sm text-muted-foreground">{s.instructions}</p>}
            </div>
            <div className={cn("space-y-4", (s.passage || s.listening) && TEXT_BESIDE_QUESTIONS)}>
              {s.passage && (
                <PassagePanel
                  heading="h3"
                  passage={s.passage}
                  className={SIDE_PANEL_UNDER_BAR}
                  ref={(h) => keepPanel(s.slug, h)}
                />
              )}
              {s.listening && (
                <ListeningPlayer
                  lockTranscript
                  listening={s.listening}
                  graded={graded}
                  className={SIDE_PANEL_UNDER_BAR}
                  ref={(h) => keepPanel(s.slug, h)}
                />
              )}
              <ol className="min-w-0 space-y-4">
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
                        onShowEvidence={
                          s.passage || s.listening ? (e) => panels.current.get(s.slug)?.show(e) : undefined
                        }
                        evidenceLabel={s.listening ? "Nghe lại đoạn này" : "Xem trong bài"}
                      />
                    </li>
                  );
                })}
              </ol>
            </div>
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
            panels.current.forEach((p) => p.clear());
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>
    </div>
  );
}
