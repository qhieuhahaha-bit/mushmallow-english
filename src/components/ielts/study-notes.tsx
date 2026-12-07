"use client";

import { useState } from "react";
import { BookMarked, ChevronDown, Search, TriangleAlert } from "lucide-react";

import type { Evidence } from "@/components/exercise/exercise-runner";
import { Button } from "@/components/ui/button";
import { SpeakButton } from "@/components/vocab/speak-button";
import type { StudyNotes as Notes } from "@/lib/content/schema";

/**
 * "Từ vựng & cấu trúc" after an IELTS text. Folded until the paper is graded
 * (the words can give answers away), then it opens by itself; learners may
 * open it earlier. Each example is quoted from the text and can be shown there.
 */
export function StudyNotes({
  notes,
  graded,
  onShow,
  showLabel,
}: {
  notes: Notes;
  graded: boolean;
  onShow: (e: Evidence) => void;
  showLabel: string;
}) {
  // null: follow grading (closed before, open after); true/false: the learner chose.
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? graded;
  const count = notes.vocab.length + notes.structures.length;
  if (!count) return null;

  return (
    <section aria-labelledby="study-notes" className="rounded-xl border bg-card">
      <button
        type="button"
        aria-expanded={open}
        aria-labelledby="study-notes"
        aria-describedby="study-notes-hint"
        onClick={() => setChoice(!open)}
        className="flex w-full items-center gap-3 rounded-xl p-5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-ink">
          <BookMarked className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span id="study-notes" className="block font-semibold">
            Từ vựng & cấu trúc cần lưu ý
          </span>
          <span id="study-notes-hint" className="block text-sm text-muted-foreground">
            {notes.vocab.length} từ / cụm từ · {notes.structures.length} cấu trúc
            {!graded && !open && " · nên xem sau khi nộp bài vì có thể lộ đáp án"}
          </span>
        </span>
        <ChevronDown
          className={open ? "size-5 rotate-180 transition-transform" : "size-5 transition-transform"}
          aria-hidden
        />
      </button>

      {open && (
        <div data-highlightable className="grid gap-6 border-t p-5 lg:grid-cols-2">
          {notes.vocab.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold">Từ vựng</h3>
              <ul className="space-y-3">
                {notes.vocab.map((v) => (
                  <li key={v.term} className="space-y-1.5 rounded-lg border bg-muted/20 p-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span lang="en" className="text-lg font-semibold">
                        {v.term}
                      </span>
                      {v.pos && <span className="text-sm text-muted-foreground italic">{v.pos}</span>}
                      {v.ipa && <span className="font-mono text-sm text-muted-foreground">{v.ipa}</span>}
                      <SpeakButton text={v.term} label={`Nghe “${v.term}”`} />
                    </div>
                    <p>{v.meaningVi}</p>
                    {v.noteVi && <p className="text-sm text-muted-foreground">{v.noteVi}</p>}
                    <Example example={v.example} onShow={onShow} showLabel={showLabel} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {notes.structures.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold">Cấu trúc câu & ngữ pháp</h3>
              <ul className="space-y-3">
                {notes.structures.map((st) => (
                  <li key={st.pattern} className="space-y-1.5 rounded-lg border bg-lavender-soft/40 p-3">
                    <p lang="en" className="font-semibold text-lavender-ink">
                      {st.pattern}
                    </p>
                    <p>{st.explanationVi}</p>
                    <Example example={st.example} onShow={onShow} showLabel={showLabel} />
                    {st.moreEn && (
                      <p className="text-sm">
                        <span className="text-muted-foreground">Thêm ví dụ: </span>
                        <span lang="en">{st.moreEn}</span>
                      </p>
                    )}
                    {st.mistakeVi && (
                      <p className="flex gap-1.5 text-sm text-blush-ink">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                        <span>{st.mistakeVi}</span>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Example({
  example,
  onShow,
  showLabel,
}: {
  example: Evidence;
  onShow: (e: Evidence) => void;
  showLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <q lang="en" className="italic">
        {example.quote}
      </q>
      <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => onShow(example)}>
        <Search aria-hidden /> {showLabel}
      </Button>
    </div>
  );
}
