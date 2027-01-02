"use client";

import { useRef } from "react";
import { Flag } from "lucide-react";

import { QuestionCard } from "@/components/exercise/exercise-runner";
import { type EvidenceHandle, PassagePanel, SIDE_PANEL } from "@/components/ielts/reading-view";
import type { PublicQuestion } from "@/lib/content/repository";
import type { Listening, Passage } from "@/lib/content/schema";
import type { GradedQuestion } from "@/lib/learning/actions";
import { cn } from "@/lib/utils";

export interface ReviewSection {
  slug: string;
  title: string;
  passage?: Passage;
  listening?: Listening;
  questions: PublicQuestion[];
}

const noop = () => {};

/** Read-only paper of a submitted attempt: the learner's answers, the key and why. */
export function AttemptReviewList({
  sections,
  graded,
  flagged,
}: {
  sections: ReviewSection[];
  graded: Record<string, GradedQuestion>;
  flagged: string[];
}) {
  const panels = useRef(new Map<string, EvidenceHandle>());
  const starts = sections.map((_, i) => sections.slice(0, i).reduce((t, x) => t + x.questions.length, 0));
  return (
    <div className="space-y-10">
      {sections.map((s, si) => (
        <section key={s.slug} aria-labelledby={`review-${s.slug}`} className="space-y-4">
          <h2 id={`review-${s.slug}`} className="text-xl font-semibold">
            {s.title}
          </h2>
          <div
            className={cn(
              "space-y-4",
              (s.passage || s.listening) && "lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0",
            )}
          >
            {s.passage && (
              <PassagePanel
                heading="h3"
                passage={s.passage}
                ref={(h) => void (h ? panels.current.set(s.slug, h) : panels.current.delete(s.slug))}
              />
            )}
            {s.listening && (
              <details open className={cn("rounded-xl border bg-card p-4", SIDE_PANEL)}>
                <summary className="cursor-pointer font-medium">Xem lại lời bài nghe</summary>
                <div lang="en" className="mt-3 space-y-2 leading-relaxed">
                  {s.listening.segments.map((seg) => (
                    <p key={seg.id}>
                      <span className="font-semibold">
                        {s.listening!.speakers.find((x) => x.id === seg.speaker)?.name}:{" "}
                      </span>
                      {seg.text}
                    </p>
                  ))}
                </div>
              </details>
            )}
            <ol className="min-w-0 space-y-4">
              {s.questions.map((q, qi) => {
                const n = starts[si] + qi + 1;
                return (
                  <li key={q.key} className="space-y-1">
                    {flagged.includes(q.key) && (
                      <p className="flex items-center gap-1 text-sm font-medium text-butter-ink">
                        <Flag className="size-3.5" aria-hidden /> Bạn đã đánh dấu câu này
                      </p>
                    )}
                    <QuestionCard
                      index={n}
                      question={q}
                      value={graded[q.key]?.given ?? ""}
                      onChange={noop}
                      graded={graded[q.key] ?? null}
                      onShowEvidence={s.passage ? (e) => panels.current.get(s.slug)?.show(e) : undefined}
                      evidenceLabel={s.passage ? "Xem trong bài" : "Chỗ có đáp án"}
                    />
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      ))}
    </div>
  );
}
