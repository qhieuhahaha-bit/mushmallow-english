"use client";

import { type ReactNode, type Ref, useImperativeHandle, useRef, useState } from "react";

import type { Evidence } from "@/components/exercise/exercise-runner";
import type { PublicQuestion } from "@/lib/content/repository";
import type { Passage, StudyNotes as Notes } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

import { Countdown } from "./countdown";
import { gradeSet, QuestionPaper, usePractice } from "./practice";
import { StudyNotes } from "./study-notes";

/** Highlights `quote` inside `text` (first occurrence). */
function WithQuote({ text, quote }: { text: string; quote: string | null }) {
  const at = quote ? text.indexOf(quote) : -1;
  if (!quote || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded bg-sky-soft px-0.5 text-foreground ring-1 ring-sky">{quote}</mark>
      {text.slice(at + quote.length)}
    </>
  );
}

/** Keeps the text or the player in view, scrolling on its own, beside the questions. */
export const SIDE_PANEL = "lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto";
/** The same under the sticky bar of a test. */
export const SIDE_PANEL_UNDER_BAR = "lg:top-38 lg:max-h-[calc(100dvh-10.5rem)]";

export type EvidenceHandle = { show: (e: Evidence) => void; clear: () => void };

/**
 * The passage of one Reading part. `ref.show(evidence)` marks the words that
 * give an answer and scrolls to them.
 */
export function PassagePanel({
  passage,
  aside,
  heading: Heading = "h2",
  className,
  ref,
}: {
  passage: Passage;
  aside?: ReactNode;
  heading?: "h2" | "h3";
  className?: string;
  ref?: Ref<EvidenceHandle>;
}) {
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const paragraphs = useRef(new Map<string, HTMLElement>());
  useImperativeHandle(ref, () => ({
    show: (e) => {
      setEvidence(e);
      paragraphs.current.get(e.ref)?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
    clear: () => setEvidence(null),
  }));

  return (
    <article
      lang="en"
      aria-label="Bài đọc"
      data-highlightable
      className={cn("space-y-4 rounded-xl border bg-card p-5", SIDE_PANEL, className)}
    >
      {(passage.title || aside) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {passage.title && <Heading className="font-serif text-2xl font-semibold">{passage.title}</Heading>}
          {aside}
        </div>
      )}
      {passage.introVi && (
        <p lang="vi" className="text-sm text-muted-foreground">
          {passage.introVi}
        </p>
      )}
      {passage.paragraphs.map((p) => (
        <p
          key={p.label}
          ref={(el) => {
            if (el) paragraphs.current.set(p.label, el);
          }}
          className={cn(
            "scroll-mt-24 rounded-lg leading-relaxed transition-colors",
            evidence?.ref === p.label && "-m-2 bg-sky-soft/60 p-2",
          )}
        >
          {passage.paragraphs.length > 1 && <span className="mr-2 font-semibold text-sky-ink">{p.label}</span>}
          <WithQuote text={p.text} quote={evidence?.ref === p.label ? evidence.quote : null} />
        </p>
      ))}
    </article>
  );
}

/**
 * IELTS Reading practice laid out like the paper test: the passage beside the
 * question paper, both of which can be highlighted. Answers are written
 * straight on the paper. After grading, "Xem trong bài" marks the words that
 * give each answer.
 */
export function ReadingView({
  slug,
  passage,
  questions,
  timeLimitMin,
  study,
}: {
  slug: string;
  passage: Passage;
  questions: PublicQuestion[];
  timeLimitMin?: number;
  study?: Notes;
}) {
  const [graded, setGraded] = useState(false);
  const panel = useRef<EvidenceHandle>(null);
  const practice = usePractice(questions, gradeSet(slug), (r) => {
    setGraded(r !== null);
    if (!r) panel.current?.clear();
  });

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <PassagePanel
          ref={panel}
          passage={passage}
          aside={timeLimitMin && <Countdown minutes={timeLimitMin} stopped={graded} />}
        />
        <section aria-labelledby="question-paper" className="min-w-0 space-y-4 rounded-xl border bg-card p-5">
          <h2 id="question-paper" className="font-semibold">
            Đề bài · Questions 1–{questions.length}
          </h2>
          <QuestionPaper
            practice={practice}
            onShowEvidence={(e) => panel.current?.show(e)}
            evidenceLabel="Xem trong bài"
          />
        </section>
      </div>
      {study && (
        <StudyNotes notes={study} graded={graded} onShow={(e) => panel.current?.show(e)} showLabel="Xem trong bài" />
      )}
    </>
  );
}
