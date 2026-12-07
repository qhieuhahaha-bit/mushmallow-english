"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { CircleCheck, CircleX, Loader2, RotateCcw, Send, Undo2 } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { PublicQuestion } from "@/lib/content/repository";
import { gradeExercise, type GradeResult, type GradedQuestion } from "@/lib/learning/actions";
import { cn } from "@/lib/utils";

import { MarkedText } from "./marked-text";

type Responses = Record<string, string>;

const TYPE_LABEL: Record<PublicQuestion["type"], string> = {
  mcq: "Trắc nghiệm",
  odd_pronunciation: "Phát âm",
  odd_stress: "Trọng âm",
  error_identification: "Tìm lỗi sai",
  gap_fill: "Điền vào chỗ trống",
  word_form: "Dạng đúng của từ",
  sentence_transformation: "Viết lại câu",
  sentence_order: "Sắp xếp câu",
};

function initialResponses(questions: PublicQuestion[]): Responses {
  return Object.fromEntries(
    questions.flatMap((q) => (q.type === "sentence_transformation" ? [[q.key, `${q.lead} `]] : [])),
  );
}

function isAnswered(q: PublicQuestion, value: string | undefined) {
  if (!value?.trim()) return false;
  if (q.type === "sentence_transformation") return value.trim() !== q.lead.trim();
  return true;
}

export function ExerciseRunner({ slug, questions }: { slug: string; questions: PublicQuestion[] }) {
  const pathname = usePathname();
  const [responses, setResponses] = useState<Responses>(() => initialResponses(questions));
  const [result, setResult] = useState<GradeResult | null>(null);
  const [pending, startTransition] = useTransition();
  const startedAt = useRef<number | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const graded = result?.ok ? new Map(result.results.map((r) => [r.key, r])) : null;
  const answeredCount = questions.filter((q) => isAnswered(q, responses[q.key])).length;

  const set = (key: string, value: string) => {
    startedAt.current ??= Date.now();
    setResponses((r) => ({ ...r, [key]: value }));
  };

  const submit = () => {
    const payload = Object.fromEntries(
      questions.filter((q) => isAnswered(q, responses[q.key])).map((q) => [q.key, responses[q.key].trim()]),
    );
    const timeSpentS = startedAt.current ? Math.round((Date.now() - startedAt.current) / 1000) : undefined;
    startTransition(async () => {
      const res = await gradeExercise({ exercise: slug, responses: payload, timeSpentS });
      setResult(res);
      if (res.ok) topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const retry = () => {
    setResponses(initialResponses(questions));
    setResult(null);
    startedAt.current = null;
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-5">
      <div ref={topRef} className="scroll-mt-24" />
      {result?.ok && <ScoreSummary result={result} loginHref={`/login?next=${encodeURIComponent(pathname)}`} />}

      <ol className="space-y-4">
        {questions.map((q, i) => (
          <li key={q.key}>
            <QuestionCard
              index={i + 1}
              question={q}
              value={responses[q.key] ?? ""}
              onChange={(v) => set(q.key, v)}
              graded={graded?.get(q.key) ?? null}
            />
          </li>
        ))}
      </ol>

      {result && !result.ok && (
        <Callout tone="warning" title="Chưa chấm được bài">
          {result.message}
        </Callout>
      )}

      <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/95 p-3 shadow-sm backdrop-blur md:bottom-4">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {result?.ok
            ? `Đúng ${result.results.filter((r) => r.correct).length}/${questions.length} câu`
            : `Đã làm ${answeredCount}/${questions.length} câu`}
        </p>
        {result?.ok ? (
          <Button onClick={retry} variant="outline">
            <RotateCcw aria-hidden /> Làm lại
          </Button>
        ) : (
          <Button onClick={submit} disabled={pending || answeredCount === 0}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            {pending ? "Đang chấm…" : "Nộp bài"}
          </Button>
        )}
      </div>
    </div>
  );
}

function ScoreSummary({ result, loginHref }: { result: Extract<GradeResult, { ok: true }>; loginHref: string }) {
  const scaled = result.max > 0 ? Math.round((100 * result.score) / result.max) / 10 : 0;
  const wrong = result.results.filter((r) => !r.correct).length;
  return (
    <Card
      className={cn(
        "gap-3",
        scaled >= 8
          ? "border-sage bg-sage-soft"
          : scaled >= 5
            ? "border-butter bg-butter-soft"
            : "border-blush bg-blush-soft",
      )}
    >
      <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
        <p className="font-serif text-4xl font-semibold">{scaled.toLocaleString("vi-VN")}/10</p>
        <p className="pb-1 text-foreground/80">
          {result.max !== 10 && `${result.score}/${result.max} điểm · `}
          {wrong === 0 ? "Chính xác tất cả, tuyệt vời!" : `${wrong} câu cần xem lại bên dưới`}
        </p>
      </div>
      {result.saved ? (
        <p className="text-sm text-foreground/80">Đã lưu kết quả. Câu sai được thêm vào Sổ lỗi sai để ôn lại.</p>
      ) : (
        <p className="text-sm text-foreground/80">
          Bạn đang làm bài với tư cách khách nên kết quả không được lưu.{" "}
          <Link href={loginHref} className="font-medium underline underline-offset-4">
            Đăng nhập
          </Link>{" "}
          để lưu tiến độ và sổ lỗi sai.
        </p>
      )}
    </Card>
  );
}

function QuestionCard({
  index,
  question: q,
  value,
  onChange,
  graded,
}: {
  index: number;
  question: PublicQuestion;
  value: string;
  onChange: (value: string) => void;
  graded: GradedQuestion | null;
}) {
  const locked = graded !== null;
  const labelId = `q-${q.key}`;
  return (
    <Card className={cn("gap-4", graded && (graded.correct ? "border-sage" : "border-blush"))}>
      <div className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lavender-soft text-sm font-semibold text-lavender-ink">
          {index}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <Badge variant="muted">{TYPE_LABEL[q.type]}</Badge>
          <QuestionPrompt question={q} id={labelId} />
        </div>
        {graded &&
          (graded.correct ? (
            <CircleCheck className="size-6 shrink-0 text-sage-ink" aria-label="Đúng" />
          ) : (
            <CircleX className="size-6 shrink-0 text-blush-ink" aria-label="Sai" />
          ))}
      </div>

      <QuestionInput question={q} value={value} onChange={onChange} locked={locked} labelId={labelId} graded={graded} />

      {graded && <Feedback graded={graded} question={q} />}
    </Card>
  );
}

function QuestionPrompt({ question: q, id }: { question: PublicQuestion; id: string }) {
  switch (q.type) {
    case "odd_pronunciation":
      return (
        <p id={id} className="font-medium">
          Chọn từ có phần gạch chân phát âm khác với các từ còn lại.
        </p>
      );
    case "odd_stress":
      return (
        <p id={id} className="font-medium">
          Chọn từ có trọng âm rơi vào vị trí khác với các từ còn lại.
        </p>
      );
    case "sentence_order":
      return (
        <p id={id} className="font-medium">
          Sắp xếp các cụm từ thành câu hoàn chỉnh.
        </p>
      );
    case "sentence_transformation":
      return (
        <div id={id} className="space-y-1">
          <p className="text-sm text-muted-foreground">
            Viết lại câu sao cho nghĩa không đổi, bắt đầu bằng từ cho sẵn.
          </p>
          <p lang="en" className="text-lg font-medium">
            {q.prompt}
          </p>
        </div>
      );
    case "word_form":
      return (
        <p id={id} lang="en" className="text-lg leading-relaxed font-medium">
          <MarkedText text={q.prompt} /> {q.word && <span className="font-semibold text-lavender-ink">({q.word})</span>}
        </p>
      );
    default:
      return (
        <p id={id} lang="en" className="text-lg leading-relaxed font-medium">
          <MarkedText text={q.prompt} />
        </p>
      );
  }
}

function QuestionInput({
  question: q,
  value,
  onChange,
  locked,
  labelId,
  graded,
}: {
  question: PublicQuestion;
  value: string;
  onChange: (v: string) => void;
  locked: boolean;
  labelId: string;
  graded: GradedQuestion | null;
}) {
  switch (q.type) {
    case "mcq":
    case "odd_pronunciation":
    case "odd_stress":
    case "error_identification":
      return (
        <div role="radiogroup" aria-labelledby={labelId} className="grid gap-2 sm:grid-cols-2">
          {q.options.map((o) => {
            const chosen = value === o.id;
            const isAnswer = graded && graded.answer === o.text;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={chosen}
                disabled={locked}
                onClick={() => onChange(o.id)}
                className={cn(
                  "flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 text-left transition-colors",
                  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  !locked && "hover:bg-accent",
                  chosen && !locked && "border-sky bg-sky-soft",
                  locked && isAnswer && "border-sage bg-sage-soft",
                  locked && chosen && !isAnswer && "border-blush bg-blush-soft",
                  locked && "cursor-default",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold uppercase",
                    chosen && "border-foreground/40 bg-card",
                  )}
                  aria-hidden
                >
                  {o.id}
                </span>
                <span lang="en" className="text-base">
                  <MarkedText text={o.text} />
                </span>
              </button>
            );
          })}
        </div>
      );
    case "gap_fill":
    case "word_form":
    case "sentence_transformation":
      return (
        <Input
          lang="en"
          aria-labelledby={labelId}
          value={value}
          disabled={locked}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={q.type === "sentence_transformation" ? undefined : "Nhập đáp án…"}
          onChange={(e) => onChange(e.target.value)}
          className={cn("h-11 text-base", graded && (graded.correct ? "border-sage" : "border-blush"))}
        />
      );
    case "sentence_order":
      return <SentenceBuilder fragments={q.fragments} value={value} onChange={onChange} locked={locked} />;
  }
}

/** Click fragments to build the sentence; click a placed fragment to take it back. */
function SentenceBuilder({
  fragments,
  value,
  onChange,
  locked,
}: {
  fragments: string[];
  value: string;
  onChange: (v: string) => void;
  locked: boolean;
}) {
  // Store the order as indexes so repeated fragments stay distinct.
  const [order, setOrder] = useState<number[]>([]);
  const update = (next: number[]) => {
    setOrder(next);
    onChange(next.map((i) => fragments[i]).join(" "));
  };
  // A reset from the parent (Làm lại) clears the value.
  if (value === "" && order.length > 0) setOrder([]);

  const chip =
    "rounded-lg border px-3 py-1.5 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default";
  return (
    <div className="space-y-3">
      <div
        className="flex min-h-12 flex-wrap items-center gap-2 rounded-lg border border-dashed bg-muted/40 p-2"
        aria-label="Câu của bạn"
      >
        {order.length === 0 && (
          <span className="px-1 text-sm text-muted-foreground">Bấm vào các cụm từ bên dưới theo thứ tự.</span>
        )}
        {order.map((i, pos) => (
          <button
            key={`${i}-${pos}`}
            type="button"
            lang="en"
            disabled={locked}
            onClick={() => update(order.filter((_, p) => p !== pos))}
            className={cn(chip, "border-sky bg-sky-soft")}
            aria-label={`Bỏ "${fragments[i]}"`}
          >
            {fragments[i]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {fragments.map((f, i) =>
          order.includes(i) ? null : (
            <button
              key={i}
              type="button"
              lang="en"
              disabled={locked}
              onClick={() => update([...order, i])}
              className={cn(chip, "bg-card hover:bg-accent")}
            >
              {f}
            </button>
          ),
        )}
        {order.length > 0 && !locked && (
          <Button type="button" variant="ghost" size="sm" onClick={() => update([])}>
            <Undo2 aria-hidden /> Xếp lại
          </Button>
        )}
      </div>
    </div>
  );
}

function Feedback({ graded, question: q }: { graded: GradedQuestion; question: PublicQuestion }) {
  const givenText =
    graded.given && "options" in q
      ? (q.options.find((o) => o.id === graded.given)?.text ?? graded.given)
      : graded.given;
  return (
    <div
      className={cn(
        "space-y-1.5 rounded-lg px-4 py-3 text-sm leading-relaxed",
        graded.correct ? "bg-sage-soft" : "bg-blush-soft",
      )}
    >
      {!graded.correct && (
        <p>
          <span className="font-semibold text-blush-ink">
            {graded.given ? "Bạn chọn/viết: " : "Bạn chưa làm câu này. "}
          </span>
          {graded.given && (
            <span lang="en" className="line-through decoration-blush-ink/60">
              <MarkedText text={givenText ?? ""} />
            </span>
          )}
        </p>
      )}
      {graded.answer && (
        <p>
          <span className={cn("font-semibold", graded.correct ? "text-sage-ink" : "text-blush-ink")}>Đáp án: </span>
          <span lang="en" className="font-medium">
            <MarkedText text={graded.answer} />
          </span>
        </p>
      )}
      <p className="text-foreground/90">{graded.explanation}</p>
    </div>
  );
}
