"use client";

import { Fragment, useRef, useState, useTransition } from "react";
import { CircleCheck, CircleX, Loader2, RotateCcw, Send } from "lucide-react";
import { usePathname } from "next/navigation";

import { Callout } from "@/components/content/callout";
import { ScoreSummary, type Evidence } from "@/components/exercise/exercise-runner";
import { Button } from "@/components/ui/button";
import { isKeyText, KEY_SEPARATOR, multiSet, toggleChoice } from "@/lib/content/multi-select";
import type { PublicQuestion } from "@/lib/content/repository";
import { gradeExercise, type GradeResult, type GradedQuestion } from "@/lib/learning/actions";
import { cn } from "@/lib/utils";
import { FlagButton } from "@/components/exam/exam-parts";

import { MapFigure } from "./map-figure";

type Graded = Extract<GradeResult, { ok: true }>;

/** Answers, grading and timing for one IELTS practice set. */
export type Grader = (responses: Record<string, string>, timeSpentS?: number) => Promise<GradeResult>;

/** Grades one practice set in the database. */
export const gradeSet =
  (slug: string): Grader =>
  (responses, timeSpentS) =>
    gradeExercise({ exercise: slug, responses, timeSpentS });

export function usePractice(questions: PublicQuestion[], grade: Grader, onGraded?: (r: Graded | null) => void) {
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [result, setResult] = useState<GradeResult | null>(null);
  const [pending, startTransition] = useTransition();
  const startedAt = useRef<number | null>(null);

  const graded = result?.ok ? new Map(result.results.map((r) => [r.key, r])) : null;
  const answered = questions.filter((q) => responses[q.key]?.trim()).length;

  const set = (key: string, value: string) => {
    startedAt.current ??= Date.now();
    setResponses((r) => ({ ...r, [key]: value }));
  };
  const submit = () => {
    const payload = Object.fromEntries(
      questions.filter((q) => responses[q.key]?.trim()).map((q) => [q.key, responses[q.key].trim()]),
    );
    const timeSpentS = startedAt.current ? Math.round((Date.now() - startedAt.current) / 1000) : undefined;
    startTransition(async () => {
      const res = await grade(payload, timeSpentS);
      setResult(res);
      if (res.ok) onGraded?.(res);
    });
  };
  const retry = () => {
    setResponses({});
    setResult(null);
    startedAt.current = null;
    onGraded?.(null);
  };
  return { questions, responses, set, submit, retry, result, graded, pending, answered };
}
export type Practice = ReturnType<typeof usePractice>;

const isChoice = (q: PublicQuestion): q is Extract<PublicQuestion, { options: unknown }> => "options" in q;
const isMatching = (q: PublicQuestion) => q.type.startsWith("matching_") || q.type === "map_labelling";
const letter = (id: string) => id.toUpperCase();
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];
/** IELTS labels headings i, ii, iii… and other options A, B, C… */
const label = (q: PublicQuestion, id: string) =>
  q.type === "matching_headings" ? ROMAN["abcdefghijkl".indexOf(id)] : letter(id);

/** "B (the river)", or just "B" where the option is the letter itself. */
function optionLabel(q: PublicQuestion, o: { id: string; text: string }) {
  if (!isMatching(q) && q.type !== "mcq" && q.type !== "multi_select") return o.text;
  return label(q, o.id) === o.text ? o.text : `${label(q, o.id)} (${o.text})`;
}

/** Questions that share the same option list (a matching group) show the list once. */
function sameOptions(a: PublicQuestion | undefined, b: PublicQuestion) {
  return (
    !!a &&
    isChoice(a) &&
    isChoice(b) &&
    isMatching(a) &&
    isMatching(b) &&
    a.options.map((o) => o.text).join("|") === b.options.map((o) => o.text).join("|")
  );
}

/* ------------------------------- Question paper ------------------------------ */

type Ctx = { n: number; value: string; set: (v: string) => void; locked: boolean; graded: GradedQuestion | null };

/**
 * The question paper, laid out like the printed test (instructions, heading
 * lists, numbered questions), with the answer boxes inside it: a box in each
 * gap, a dropdown beside each matching question, buttons for TRUE/FALSE/NOT
 * GIVEN and clickable options A–D. After grading each question shows the
 * answer, the explanation and where the evidence is.
 */
export function QuestionPaper({
  practice,
  onShowEvidence,
  evidenceLabel,
}: {
  practice: Practice;
  onShowEvidence?: (e: Evidence) => void;
  evidenceLabel: string;
}) {
  const top = useRef<HTMLDivElement>(null);
  return (
    <div className="space-y-4">
      <PracticeResult practice={practice} anchor={top} />
      <PaperBody practice={practice} onShowEvidence={onShowEvidence} evidenceLabel={evidenceLabel} />
      <SubmitBar practice={practice} anchor={top} />
    </div>
  );
}

/** Score card after grading (and the place the page scrolls to on submit). */
export function PracticeResult({
  practice,
  anchor,
}: {
  practice: Practice;
  anchor: React.RefObject<HTMLDivElement | null>;
}) {
  const pathname = usePathname();
  const { result } = practice;
  return (
    <div ref={anchor} className="scroll-mt-24 space-y-3">
      {result?.ok && <ScoreSummary result={result} loginHref={`/login?next=${encodeURIComponent(pathname)}`} />}
      {result && !result.ok && (
        <Callout tone="warning" title="Chưa chấm được bài">
          {result.message}
        </Callout>
      )}
    </div>
  );
}

/**
 * Questions of the paper, numbered from `start` (a full test numbers 1–40
 * across its parts). `questions` defaults to the whole set.
 */
export function PaperBody({
  practice,
  questions = practice.questions,
  start = 1,
  onShowEvidence,
  evidenceLabel,
  flags,
  onFlag,
}: {
  practice: Practice;
  questions?: PublicQuestion[];
  start?: number;
  onShowEvidence?: (e: Evidence) => void;
  evidenceLabel: string;
  /** Exam mode: questions marked for review, and the toggle. */
  flags?: string[];
  onFlag?: (key: string) => void;
}) {
  const { responses, set, graded } = practice;
  const locked = !!graded;
  return (
    <div lang="en" data-highlightable className="space-y-4">
      {questions.map((q, i) => {
        const n = start + i;
        // "Which paragraph…" questions use the paragraph letters, so there is no list to show.
        const lettersOnly = isChoice(q) && q.options.every((o) => o.text === letter(o.id));
        const showList = isChoice(q) && isMatching(q) && !lettersOnly && !sameOptions(questions[i - 1], q);
        const g = graded?.get(q.key) ?? null;
        const multi = multiSet(questions, i);
        // The first number of a "Choose TWO" set shows the whole set.
        if (multi && multi.start !== i) return null;
        const shown = questions.slice(i, i + (multi?.size ?? 1));
        const showMap = q.type === "map_labelling" && questions[i - 1]?.type !== "map_labelling";
        return (
          <Fragment key={q.key}>
            {q.group && (
              <p className="rounded-lg bg-lavender-soft px-4 py-2 font-semibold text-lavender-ink">{q.group}</p>
            )}
            {showMap && <MapFigure map={q.map} />}
            {showList && (
              <div className="rounded-lg border bg-muted/30 px-4 py-3">
                <p className="mb-1 text-sm font-semibold">
                  {q.type === "matching_headings" ? "List of Headings" : "List of options"}
                </p>
                <ul className="space-y-0.5">
                  {q.options.map((o) => (
                    <li key={o.id}>
                      <span className="mr-2 inline-block min-w-6 font-semibold">{label(q, o.id)}</span>
                      {o.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div id={`paper-${q.key}`} className="scroll-mt-24">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  {multi && isChoice(q) ? (
                    <MultiQuestion
                      question={q}
                      numbers={shown.map((_, j) => n + j)}
                      chosen={shown.map((s) => responses[s.key] ?? "").filter(Boolean)}
                      onChange={(ids) => shown.forEach((s, j) => set(s.key, ids[j] ?? ""))}
                      locked={locked}
                      answer={g?.answer ?? null}
                    />
                  ) : (
                    <PaperQuestion
                      question={q}
                      ctx={{ n, value: responses[q.key] ?? "", set: (v) => set(q.key, v), locked, graded: g }}
                    />
                  )}
                </div>
                {onFlag && !locked && (
                  <div className="flex shrink-0 flex-col gap-1">
                    {shown.map((s, j) => (
                      <FlagButton
                        key={s.key}
                        n={n + j}
                        flagged={!!flags?.includes(s.key)}
                        onToggle={() => onFlag(s.key)}
                      />
                    ))}
                  </div>
                )}
              </div>
              {shown.map((s, j) => {
                const result = graded?.get(s.key);
                return (
                  <Fragment key={s.key}>
                    {j > 0 && <span id={`paper-${s.key}`} className="block scroll-mt-24" />}
                    {result && (
                      <PaperFeedback
                        n={multi ? n + j : undefined}
                        graded={result}
                        question={s}
                        onShowEvidence={onShowEvidence}
                        evidenceLabel={evidenceLabel}
                      />
                    )}
                  </Fragment>
                );
              })}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

/** Answered count, then "Nộp bài" (or "Làm lại" once graded). */
export function SubmitBar({
  practice,
  anchor,
}: {
  practice: Practice;
  anchor: React.RefObject<HTMLDivElement | null>;
}) {
  const { questions, submit, retry, result, pending, answered } = practice;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
      <span className="text-sm text-muted-foreground" aria-live="polite">
        {result?.ok
          ? `Đúng ${result.results.filter((r) => r.correct).length}/${questions.length} câu`
          : `Đã làm ${answered}/${questions.length} câu`}
      </span>
      {result?.ok ? (
        <Button onClick={retry} variant="outline">
          <RotateCcw aria-hidden /> Làm lại
        </Button>
      ) : (
        <Button
          onClick={() => {
            submit();
            window.setTimeout(() => anchor.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 400);
          }}
          disabled={pending || answered === 0}
        >
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          {pending ? "Đang chấm…" : "Nộp bài"}
        </Button>
      )}
    </div>
  );
}

function Num({ n }: { n: number }) {
  return (
    <span className="mr-2 inline-flex size-7 shrink-0 items-center justify-center rounded-md border border-foreground/30 text-sm font-semibold">
      {n}
    </span>
  );
}

function Mark({ graded }: { graded: GradedQuestion | null }) {
  if (!graded) return null;
  return graded.correct ? (
    <CircleCheck className="ml-1 inline size-4 shrink-0 align-middle text-sage-ink" aria-label="Đúng" />
  ) : (
    <CircleX className="ml-1 inline size-4 shrink-0 align-middle text-blush-ink" aria-label="Sai" />
  );
}

const stateBorder = (g: GradedQuestion | null) =>
  g && (g.correct ? "border-sage bg-sage-soft/40" : "border-blush bg-blush-soft/40");

/** "Plants give ___ back" → "Plants give (9) [box] back". */
function WithGap({ text, ctx }: { text: string; ctx: Ctx }) {
  const parts = text.split(/_{3,}/);
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {p}
          {/* One answer per question: any later gap is shown as a plain blank. */}
          {i > 0 && i < parts.length - 1 && (
            <span className="mx-1 inline-block w-12 border-b-2 border-foreground/50 align-baseline" aria-hidden />
          )}
          {i === 0 && (
            <span className="mx-1 inline-flex items-center gap-1 align-middle font-semibold">
              ({ctx.n})
              <input
                lang="en"
                aria-label={`Câu ${ctx.n}`}
                value={ctx.value}
                disabled={ctx.locked}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(e) => ctx.set(e.target.value)}
                className={cn(
                  "h-8 w-36 rounded-md border bg-card px-2 text-sm font-normal outline-none",
                  "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-90",
                  stateBorder(ctx.graded),
                )}
              />
              <Mark graded={ctx.graded} />
            </span>
          )}
        </Fragment>
      ))}
    </>
  );
}

/** "Choose TWO letters, A–E": one list of checkboxes that fills two (or three) numbers. */
function MultiQuestion({
  question: q,
  numbers,
  chosen,
  onChange,
  locked,
  answer,
}: {
  question: Extract<PublicQuestion, { options: unknown }>;
  numbers: number[];
  chosen: string[];
  onChange: (ids: string[]) => void;
  locked: boolean;
  answer: string | null;
}) {
  const name = `Câu ${numbers.join(", ")}`;
  const full = chosen.length >= numbers.length;
  return (
    <div className="space-y-2">
      <p className="flex items-start leading-relaxed">
        {numbers.map((n) => (
          <Num key={n} n={n} />
        ))}
        <span>{q.prompt}</span>
      </p>
      <div role="group" aria-label={name} className="space-y-1 pl-9">
        {q.options.map((o) => {
          const on = chosen.includes(o.id);
          const isKey = locked && isKeyText(q.type, answer, o.text);
          return (
            <button
              key={o.id}
              type="button"
              role="checkbox"
              aria-checked={on}
              disabled={locked || (full && !on)}
              onClick={() => onChange(toggleChoice(chosen, o.id, numbers.length))}
              className={cn(
                "flex w-full items-start gap-2 rounded-md border px-3 py-1.5 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                !on && !isKey && "border-transparent",
                !locked && !(full && !on) && "hover:bg-accent",
                on && !locked && "border-sky bg-sky-soft",
                isKey && "border-sage bg-sage-soft",
                locked && on && !isKey && "border-blush bg-blush-soft",
              )}
            >
              <span
                aria-hidden
                className="mt-1 flex size-4 shrink-0 items-center justify-center rounded border border-foreground/50 bg-card text-xs leading-none font-bold"
              >
                {on && "✓"}
              </span>
              <span className="inline-block min-w-5 font-semibold">{label(q, o.id)}</span>
              <span>{o.text}</span>
            </button>
          );
        })}
      </div>
      {!locked && (
        <p lang="vi" className="pl-9 text-sm text-muted-foreground" aria-live="polite">
          Đã chọn {chosen.length}/{numbers.length}
          {full && " · muốn đổi thì bỏ chọn một ô trước"}
        </p>
      )}
    </div>
  );
}

function PaperQuestion({ question: q, ctx }: { question: PublicQuestion; ctx: Ctx }) {
  const { n, value, set, locked, graded: g } = ctx;

  if ("wordLimit" in q || q.type === "gap_fill" || q.type === "word_form") {
    // A prompt without a gap ("What is…?") gets its box at the end.
    const text = /_{3,}/.test(q.prompt) ? q.prompt : `${q.prompt} ___`;
    return (
      <p className="leading-loose">
        <WithGap text={text} ctx={ctx} />
      </p>
    );
  }

  if (isChoice(q) && isMatching(q)) {
    return (
      <p className="flex flex-wrap items-center gap-y-1">
        <Num n={n} />
        <span className="mr-2">{q.prompt}</span>
        <select
          aria-label={`Câu ${n}`}
          value={value}
          disabled={locked}
          onChange={(e) => set(e.target.value)}
          className={cn("h-8 w-24 rounded-md border bg-card px-2 text-sm", stateBorder(g))}
        >
          <option value="">–</option>
          {q.options.map((o) => (
            <option key={o.id} value={o.id}>
              {label(q, o.id)}
            </option>
          ))}
        </select>
        <Mark graded={g} />
      </p>
    );
  }

  if (isChoice(q)) {
    const fixed = q.type === "tfng" || q.type === "ynng";
    return (
      <div className="space-y-2">
        <p className="flex items-start leading-relaxed">
          <Num n={n} />
          <span>
            {q.prompt}
            <Mark graded={g} />
          </span>
        </p>
        <div
          role="radiogroup"
          aria-label={`Câu ${n}`}
          className={cn("pl-9", fixed ? "flex flex-wrap gap-2" : "space-y-1")}
        >
          {q.options.map((o) => {
            const chosen = value === o.id;
            const isAnswer = !!g && g.answer === o.text;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={chosen}
                disabled={locked}
                onClick={() => set(o.id)}
                className={cn(
                  "rounded-md border text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  fixed ? "h-8 px-3 text-sm font-semibold" : "flex w-full items-start gap-2 px-3 py-1.5",
                  !fixed && !chosen && !(locked && isAnswer) && "border-transparent",
                  !locked && "hover:bg-accent",
                  chosen && !locked && "border-sky bg-sky-soft",
                  locked && isAnswer && "border-sage bg-sage-soft",
                  locked && chosen && !isAnswer && "border-blush bg-blush-soft",
                )}
              >
                {fixed ? (
                  o.text
                ) : (
                  <>
                    <span className="inline-block min-w-6 font-semibold">{label(q, o.id)}</span>
                    <span>{o.text}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Other written answers (rare in IELTS sets): prompt, then a box.
  return (
    <div className="space-y-2">
      <p className="flex items-start leading-relaxed">
        <Num n={n} />
        <span>{q.prompt}</span>
      </p>
      <div className="flex items-center pl-9">
        <input
          lang="en"
          aria-label={`Câu ${n}`}
          value={value}
          disabled={locked}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => set(e.target.value)}
          className={cn("h-8 w-full max-w-md rounded-md border bg-card px-2 text-sm", stateBorder(g))}
        />
        <Mark graded={g} />
      </div>
    </div>
  );
}

function answerLabel(q: PublicQuestion, given: string | null) {
  if (!given) return null;
  if (isChoice(q)) {
    const o = q.options.find((x) => x.id === given);
    return o ? optionLabel(q, o) : given;
  }
  return given;
}

function PaperFeedback({
  n,
  graded,
  question: q,
  onShowEvidence,
  evidenceLabel,
}: {
  /** Shown when several numbers share one question. */
  n?: number;
  graded: GradedQuestion;
  question: PublicQuestion;
  onShowEvidence?: (e: Evidence) => void;
  evidenceLabel: string;
}) {
  const keys = isChoice(q) ? q.options.filter((o) => isKeyText(q.type, graded.answer, o.text)) : [];
  return (
    <div
      lang="vi"
      className={cn(
        "mt-2 space-y-1 rounded-lg px-4 py-2.5 text-sm leading-relaxed",
        graded.correct ? "bg-sage-soft" : "bg-blush-soft",
      )}
    >
      <p className="flex flex-wrap items-center gap-x-2">
        {graded.correct ? (
          <CircleCheck className="size-4 text-sage-ink" aria-label="Đúng" />
        ) : (
          <CircleX className="size-4 text-blush-ink" aria-label="Sai" />
        )}
        {n !== undefined && <span className="font-semibold">Câu {n}.</span>}
        <span className="font-semibold">Đáp án:</span>
        <span lang="en" className="font-medium">
          {keys.length ? keys.map((o) => optionLabel(q, o)).join(KEY_SEPARATOR) : graded.answer}
        </span>
        {!graded.correct && (
          <span className="text-blush-ink">
            · Bạn: <span lang="en">{answerLabel(q, graded.given) ?? "chưa làm"}</span>
          </span>
        )}
      </p>
      <p>{graded.explanation}</p>
      {graded.evidence && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold">Bằng chứng:</span>
          <span lang="en" className="italic">
            “{graded.evidence.quote}”
          </span>
          {onShowEvidence && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7"
              onClick={() => onShowEvidence(graded.evidence!)}
            >
              {evidenceLabel}
            </Button>
          )}
        </p>
      )}
    </div>
  );
}
