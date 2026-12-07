"use client";

import { useRef, useState } from "react";

import { ExerciseRunner, type Evidence } from "@/components/exercise/exercise-runner";
import type { PublicQuestion } from "@/lib/content/repository";
import type { Passage } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

import { Countdown } from "./countdown";

/** Highlights `quote` inside `text` (first occurrence). */
function WithQuote({ text, quote }: { text: string; quote: string | null }) {
  const at = quote ? text.indexOf(quote) : -1;
  if (!quote || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded bg-butter px-0.5 text-foreground">{quote}</mark>
      {text.slice(at + quote.length)}
    </>
  );
}

/**
 * IELTS Reading practice: the passage and the questions side by side on wide
 * screens (stacked on phones). After grading, "Xem trong bài" highlights the
 * words that give each answer.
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

  const show = (e: Evidence) => {
    setEvidence(e);
    const el = paragraphs.current.get(e.ref);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <article
        lang="en"
        aria-label="Bài đọc"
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
              evidence?.ref === p.label && "bg-butter-soft p-2 -m-2",
            )}
          >
            {passage.paragraphs.length > 1 && <span className="mr-2 font-semibold text-sky-ink">{p.label}</span>}
            <WithQuote text={p.text} quote={evidence?.ref === p.label ? evidence.quote : null} />
          </p>
        ))}
      </article>

      <section aria-label="Câu hỏi" className="min-w-0">
        <ExerciseRunner
          slug={slug}
          questions={questions}
          onGraded={(r) => {
            setGraded(r !== null);
            if (!r) setEvidence(null);
          }}
          onShowEvidence={show}
          evidenceLabel="Xem trong bài"
        />
      </section>
    </div>
  );
}
