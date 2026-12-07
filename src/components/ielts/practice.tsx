"use client";

import { Fragment, useRef, useState, useTransition } from "react";
import { CircleCheck, CircleX, Loader2, RotateCcw, Send } from "lucide-react";
import { usePathname } from "next/navigation";

import { Callout } from "@/components/content/callout";
import { ScoreSummary, type Evidence } from "@/components/exercise/exercise-runner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PublicQuestion } from "@/lib/content/repository";
import { gradeExercise, type GradeResult, type GradedQuestion } from "@/lib/learning/actions";
import { cn } from "@/lib/utils";

type Graded = Extract<GradeResult, { ok: true }>;

/** Answers, grading and timing for one IELTS practice set. */
export function usePractice(slug: string, questions: PublicQuestion[], onGraded?: (r: Graded | null) => void) {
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
      const res = await gradeExercise({ exercise: slug, responses: payload, timeSpentS });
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
const isMatching = (q: PublicQuestion) => q.type.startsWith("matching_");
const letter = (id: string) => id.toUpperCase();
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];
/** IELTS labels headings i, ii, iii… and other options A, B, C… */
const label = (q: PublicQuestion, id: string) =>
  q.type === "matching_headings" ? ROMAN["abcdefghijkl".indexOf(id)] : letter(id);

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

/**
 * The question paper: instructions, questions and options to read (and
 * highlight). Answers go on the answer sheet. After grading, each question
 * shows the answer, the explanation and where the evidence is.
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
  const { questions, graded } = practice;
  return (
    <div lang="en" data-highlightable className="space-y-4">
      {questions.map((q, i) => {
        const n = i + 1;
        const showList = isChoice(q) && isMatching(q) && !sameOptions(questions[i - 1], q);
        const g = graded?.get(q.key) ?? null;
        return (
          <Fragment key={q.key}>
            {q.group && (
              <p className="rounded-lg bg-lavender-soft px-4 py-2 font-semibold text-lavender-ink">{q.group}</p>
            )}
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
              <PaperQuestion question={q} n={n} />
              {g && (
                <PaperFeedback graded={g} question={q} onShowEvidence={onShowEvidence} evidenceLabel={evidenceLabel} />
              )}
            </div>
          </Fragment>
        );
      })}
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

/** "Plants give ___ back" → "Plants give (9) ________ back". */
function WithGap({ text, n }: { text: string; n: number }) {
  const parts = text.split(/_{3,}/);
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {p}
          {i < parts.length - 1 && (
            <span className="mx-1 inline-flex items-baseline gap-1 font-semibold">
              ({n})<span className="inline-block w-16 border-b-2 border-foreground/50" aria-label="chỗ trống" />
            </span>
          )}
        </Fragment>
      ))}
    </>
  );
}

function PaperQuestion({ question: q, n }: { question: PublicQuestion; n: number }) {
  if ("wordLimit" in q || q.type === "gap_fill" || q.type === "word_form") {
    return (
      <p className="leading-relaxed">
        <WithGap text={q.prompt} n={n} />
      </p>
    );
  }
  if (isChoice(q) && isMatching(q)) {
    return (
      <p className="flex items-center">
        <Num n={n} />
        {q.prompt}
        <span className="ml-2 inline-block w-16 border-b-2 border-foreground/50" aria-hidden />
      </p>
    );
  }
  if (isChoice(q) && (q.type === "tfng" || q.type === "ynng")) {
    return (
      <p className="flex items-start leading-relaxed">
        <Num n={n} />
        <span>{q.prompt}</span>
      </p>
    );
  }
  return (
    <div className="space-y-1.5">
      <p className="flex items-start leading-relaxed">
        <Num n={n} />
        <span>{q.prompt}</span>
      </p>
      {isChoice(q) && (
        <ul className="space-y-0.5 pl-9">
          {q.options.map((o) => (
            <li key={o.id}>
              <span className="mr-2 inline-block min-w-6 font-semibold">{label(q, o.id)}</span>
              {o.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function answerLabel(q: PublicQuestion, given: string | null) {
  if (!given) return null;
  if (isChoice(q)) {
    const o = q.options.find((x) => x.id === given);
    return o ? (isMatching(q) || q.type === "mcq" ? `${label(q, o.id)} (${o.text})` : o.text) : given;
  }
  return given;
}

function PaperFeedback({
  graded,
  question: q,
  onShowEvidence,
  evidenceLabel,
}: {
  graded: GradedQuestion;
  question: PublicQuestion;
  onShowEvidence?: (e: Evidence) => void;
  evidenceLabel: string;
}) {
  const answerId = isChoice(q) ? q.options.find((o) => o.text === graded.answer)?.id : null;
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
        <span className="font-semibold">Đáp án:</span>
        <span lang="en" className="font-medium">
          {answerId && (isMatching(q) || q.type === "mcq") ? `${label(q, answerId)} (${graded.answer})` : graded.answer}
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

/* -------------------------------- Answer sheet ------------------------------- */

const SHORT: Record<string, string> = { TRUE: "TRUE", FALSE: "FALSE", "NOT GIVEN": "NG", YES: "YES", NO: "NO" };

/** Numbered answer boxes only, like the IELTS answer sheet. */
export function AnswerSheet({ practice }: { practice: Practice }) {
  const pathname = usePathname();
  const { questions, responses, set, submit, retry, result, graded, pending, answered } = practice;
  const locked = !!graded;

  return (
    <section aria-labelledby="answer-sheet" className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="answer-sheet" className="font-semibold">
          Phiếu trả lời
        </h2>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {result?.ok
            ? `Đúng ${result.results.filter((r) => r.correct).length}/${questions.length} câu`
            : `Đã làm ${answered}/${questions.length} câu`}
        </span>
      </div>

      {result?.ok && <ScoreSummary result={result} loginHref={`/login?next=${encodeURIComponent(pathname)}`} />}

      <ol className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
        {questions.map((q, i) => {
          const n = i + 1;
          const g = graded?.get(q.key) ?? null;
          const value = responses[q.key] ?? "";
          const name = `Câu ${n}`;
          return (
            <li key={q.key} className="flex items-center gap-2">
              <a
                href={`#paper-${q.key}`}
                className="w-7 shrink-0 text-right text-sm font-semibold tabular-nums hover:underline"
                title="Xem câu hỏi"
              >
                {n}
              </a>
              <div className="min-w-0 flex-1">
                {isChoice(q) && !isMatching(q) ? (
                  <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-1">
                    {q.options.map((o) => {
                      const chosen = value === o.id;
                      const isAnswer = g && g.answer === o.text;
                      const text = q.type === "tfng" || q.type === "ynng" ? SHORT[o.text] : letter(o.id);
                      return (
                        <button
                          key={o.id}
                          type="button"
                          role="radio"
                          aria-checked={chosen}
                          aria-label={q.type === "tfng" || q.type === "ynng" ? o.text : `${letter(o.id)}: ${o.text}`}
                          title={o.text}
                          disabled={locked}
                          onClick={() => set(q.key, o.id)}
                          className={cn(
                            "h-8 min-w-8 rounded-md border px-2 text-xs font-semibold transition-colors",
                            "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                            !locked && "hover:bg-accent",
                            chosen && !locked && "border-sky bg-sky-soft",
                            locked && isAnswer && "border-sage bg-sage-soft",
                            locked && chosen && !isAnswer && "border-blush bg-blush-soft",
                          )}
                        >
                          {text}
                        </button>
                      );
                    })}
                  </div>
                ) : isChoice(q) ? (
                  <select
                    aria-label={name}
                    value={value}
                    disabled={locked}
                    onChange={(e) => set(q.key, e.target.value)}
                    className={cn(
                      "h-8 w-24 rounded-md border bg-card px-2 text-sm",
                      g && (g.correct ? "border-sage" : "border-blush"),
                    )}
                  >
                    <option value="">–</option>
                    {q.options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {label(q, o.id)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    lang="en"
                    aria-label={name}
                    value={value}
                    disabled={locked}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    onChange={(e) => set(q.key, e.target.value)}
                    className={cn("h-8 text-sm", g && (g.correct ? "border-sage" : "border-blush"))}
                  />
                )}
              </div>
              {g &&
                (g.correct ? (
                  <CircleCheck className="size-4 shrink-0 text-sage-ink" aria-label="Đúng" />
                ) : (
                  <CircleX className="size-4 shrink-0 text-blush-ink" aria-label="Sai" />
                ))}
            </li>
          );
        })}
      </ol>

      {result && !result.ok && (
        <Callout tone="warning" title="Chưa chấm được bài">
          {result.message}
        </Callout>
      )}

      <div className="flex justify-end">
        {result?.ok ? (
          <Button onClick={retry} variant="outline">
            <RotateCcw aria-hidden /> Làm lại
          </Button>
        ) : (
          <Button onClick={submit} disabled={pending || answered === 0}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            {pending ? "Đang chấm…" : "Nộp bài"}
          </Button>
        )}
      </div>
    </section>
  );
}
