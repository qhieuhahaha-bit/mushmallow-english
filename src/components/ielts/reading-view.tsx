"use client";

import { useRef, useState } from "react";

import type { Evidence } from "@/components/exercise/exercise-runner";
import type { PublicQuestion } from "@/lib/content/repository";
import type { Passage } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

import { Countdown } from "./countdown";
import { HighlightProvider } from "./highlighter";
import { AnswerSheet, QuestionPaper, usePractice } from "./practice";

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

/**
 * IELTS Reading practice laid out like the paper test: the passage, the
 * question paper (both can be highlighted) and a separate answer sheet with
 * numbered boxes. After grading, "Xem trong bài" marks the words that give
 * each answer.
 */
export function ReadingView({
  slug,
  passage,
  questions,
  timeLimitMin,
}: {
  slug: string;
  passage: Passage;
  questions: PublicQuestion[];
  timeLimitMin?: number;
}) {
  const [graded, setGraded] = useState(false);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const paragraphs = useRef(new Map<string, HTMLElement>());
  const practice = usePractice(slug, questions, (r) => {
    setGraded(r !== null);
    if (!r) setEvidence(null);
  });

  const show = (e: Evidence) => {
    setEvidence(e);
    paragraphs.current.get(e.ref)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <HighlightProvider>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <article
          lang="en"
          aria-label="Bài đọc"
          data-highlightable
          className="space-y-4 rounded-xl border bg-card p-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold">{passage.title}</h2>
            {timeLimitMin && <Countdown minutes={timeLimitMin} stopped={graded} />}
          </div>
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

        <div className="min-w-0 space-y-6">
          <section aria-labelledby="question-paper" className="space-y-4 rounded-xl border bg-card p-5">
            <h2 id="question-paper" className="font-semibold">
              Đề bài · Questions 1–{questions.length}
            </h2>
            <QuestionPaper practice={practice} onShowEvidence={show} evidenceLabel="Xem trong bài" />
          </section>
          <AnswerSheet practice={practice} />
        </div>
      </div>
    </HighlightProvider>
  );
}
