"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PublicQuestion } from "@/lib/content/repository";
import type { Listening, Passage, StudyNotes as Notes } from "@/lib/content/schema";
import { gradeTest } from "@/lib/learning/actions";
import { cn } from "@/lib/utils";

import { Countdown } from "./countdown";
import { ListeningPlayer } from "./listening-view";
import { PaperBody, PracticeResult, SubmitBar, usePractice } from "./practice";
import { type EvidenceHandle, PassagePanel } from "./reading-view";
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

/**
 * A full IELTS Listening (4 sections) or Reading (3 passages) test. One timer
 * and one submission for the whole test; questions are numbered 1–40 across
 * the parts and the band comes from the total score.
 */
export function TestView({
  slug,
  skill,
  parts,
  timeLimitMin,
}: {
  slug: string;
  skill: "listening" | "reading";
  parts: TestPart[];
  timeLimitMin: number;
}) {
  const [active, setActive] = useState(0);
  const [graded, setGraded] = useState(false);
  const panel = useRef<EvidenceHandle>(null);
  const top = useRef<HTMLDivElement>(null);
  const paperTop = useRef<HTMLDivElement>(null);

  const partOf = new Map(parts.flatMap((p) => p.questions.map((q) => [q.key, p.slug])));
  const starts = parts.map((_, i) => 1 + parts.slice(0, i).reduce((n, p) => n + p.questions.length, 0));
  const practice = usePractice(
    parts.flatMap((p) => p.questions),
    (responses, timeSpentS) => {
      const byPart: Record<string, Record<string, string>> = {};
      for (const [key, value] of Object.entries(responses)) {
        const part = partOf.get(key);
        if (part) (byPart[part] ??= {})[key] = value;
      }
      return gradeTest({ test: slug, responses: byPart, timeSpentS });
    },
    (r) => {
      setGraded(r !== null);
      if (!r) panel.current?.clear();
    },
  );

  const word = skill === "listening" ? "Part" : "Passage";
  const part = parts[active];
  const go = (i: number) => {
    panel.current?.clear();
    setActive(i);
    paperTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const countIn = (p: TestPart) => {
    if (practice.graded) return `${p.questions.filter((q) => practice.graded!.get(q.key)?.correct).length} đúng`;
    return `${p.questions.filter((q) => practice.responses[q.key]?.trim()).length}/${p.questions.length}`;
  };
  const end = starts[active] + part.questions.length - 1;

  return (
    <div className="space-y-4">
      <PracticeResult practice={practice} anchor={top} />

      <div
        ref={paperTop}
        className="flex scroll-mt-20 flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3"
      >
        <div role="tablist" aria-label={`Các ${word.toLowerCase()} của đề`} className="flex flex-wrap gap-2">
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
              <span className="block font-semibold">
                {word} {p.number}
              </span>
              <span className="block text-xs text-muted-foreground tabular-nums">
                Câu {starts[i]}–{starts[i] + p.questions.length - 1} · {countIn(p)}
              </span>
            </button>
          ))}
        </div>
        <Countdown minutes={timeLimitMin} stopped={graded} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start" role="tabpanel" aria-label={`${word} ${part.number}`}>
        {part.passage && <PassagePanel key={part.slug} ref={panel} passage={part.passage} />}
        {part.listening && <ListeningPlayer key={part.slug} ref={panel} listening={part.listening} graded={graded} />}
        <section aria-labelledby="question-paper" className="min-w-0 space-y-4 rounded-xl border bg-card p-5">
          <h2 id="question-paper" className="font-semibold">
            {word} {part.number} · Questions {starts[active]}–{end}
          </h2>
          <PaperBody
            practice={practice}
            questions={part.questions}
            start={starts[active]}
            onShowEvidence={(e) => panel.current?.show(e)}
            evidenceLabel={skill === "listening" ? "Nghe lại đoạn này" : "Xem trong bài"}
          />
          <div className="flex justify-between gap-2">
            {active > 0 ? (
              <Button variant="outline" size="sm" onClick={() => go(active - 1)}>
                <ChevronLeft aria-hidden /> {word} {parts[active - 1].number}
              </Button>
            ) : (
              <span />
            )}
            {active < parts.length - 1 && (
              <Button variant="outline" size="sm" onClick={() => go(active + 1)}>
                {word} {parts[active + 1].number} <ChevronRight aria-hidden />
              </Button>
            )}
          </div>
          <SubmitBar practice={practice} anchor={top} />
        </section>
      </div>
      {part.study && (
        <StudyNotes
          key={part.slug}
          notes={part.study}
          graded={graded}
          onShow={(e) => panel.current?.show(e)}
          showLabel={skill === "listening" ? "Nghe đoạn này" : "Xem trong bài"}
        />
      )}
    </div>
  );
}
