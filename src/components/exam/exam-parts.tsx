"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Flag, Loader2, RotateCcw, Send, Timer, WifiOff } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { ScoreSummary } from "@/components/exercise/exercise-runner";
import { Button } from "@/components/ui/button";
import { tagLabel } from "@/lib/learning/tag-labels";
import { cn } from "@/lib/utils";

import type { Exam } from "./use-exam";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Exam clock: counts down to `endsAt`, then calls onTimeUp once. */
export function ExamClock({ endsAt, stopped, onTimeUp }: { endsAt: number; stopped: boolean; onTimeUp: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const fired = useRef(false);
  const left = Math.max(0, Math.round((endsAt - now) / 1000));

  useEffect(() => {
    if (stopped) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [stopped]);

  useEffect(() => {
    if (left === 0 && !stopped && !fired.current) {
      fired.current = true;
      onTimeUp();
    }
  }, [left, stopped, onTimeUp]);

  return (
    <span
      role="timer"
      aria-label={`Còn ${mmss(left)}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold tabular-nums",
        left <= 300 && !stopped ? "border-blush bg-blush-soft text-blush-ink" : "bg-card",
      )}
    >
      <Timer className="size-4" aria-hidden />
      {stopped ? "Đã nộp" : `Còn ${mmss(left)}`}
    </span>
  );
}

export interface NavItem {
  key: string;
  n: number;
  answered: boolean;
  flagged: boolean;
  correct?: boolean;
}

/** Grid of question numbers: answered, flagged, and after grading right or wrong. */
export function ExamNavigator({ items, onJump }: { items: NavItem[]; onJump: (key: string) => void }) {
  return (
    <nav aria-label="Danh sách câu hỏi" className="space-y-2">
      <ol className="flex flex-wrap gap-1.5">
        {items.map((it) => (
          <li key={it.key}>
            <button
              type="button"
              onClick={() => onJump(it.key)}
              aria-label={`Câu ${it.n}${it.flagged ? ", đã đánh dấu" : ""}${it.answered ? ", đã làm" : ", chưa làm"}`}
              className={cn(
                "relative flex size-8 items-center justify-center rounded-md border text-xs font-semibold tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                it.correct === true
                  ? "border-sage bg-sage-soft text-sage-ink"
                  : it.correct === false
                    ? "border-blush bg-blush-soft text-blush-ink"
                    : it.answered
                      ? "border-sky bg-sky-soft text-sky-ink"
                      : "bg-card text-muted-foreground",
              )}
            >
              {it.n}
              {it.flagged && (
                <Flag className="absolute -top-1.5 -right-1.5 size-3.5 fill-butter text-butter-ink" aria-hidden />
              )}
            </button>
          </li>
        ))}
      </ol>
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>
          <span className="mr-1 inline-block size-2.5 rounded-sm border border-sky bg-sky-soft align-middle" /> Đã làm
        </span>
        <span>
          <Flag className="mr-1 inline size-3 fill-butter text-butter-ink" aria-hidden /> Cần xem lại
        </span>
      </p>
    </nav>
  );
}

export function FlagButton({ flagged, onToggle, n }: { flagged: boolean; onToggle: () => void; n: number }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={flagged}
      aria-label={`Đánh dấu câu ${n} để xem lại`}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        flagged ? "border-butter bg-butter-soft text-butter-ink" : "bg-card text-muted-foreground hover:bg-accent",
      )}
    >
      <Flag className={cn("size-3.5", flagged && "fill-butter")} aria-hidden />
      {flagged ? "Đã đánh dấu" : "Đánh dấu"}
    </button>
  );
}

export function OfflineNotice({ waiting, restored }: { waiting: boolean; restored: boolean }) {
  if (waiting) {
    return (
      <Callout tone="warning" title="Đang mất kết nối">
        <span className="flex items-start gap-2">
          <WifiOff className="mt-0.5 size-4 shrink-0" aria-hidden />
          Bài làm đã được lưu trên máy này. Khi có mạng trở lại, bài sẽ tự được nộp; bạn không cần làm gì thêm.
        </span>
      </Callout>
    );
  }
  if (restored) {
    return (
      <Callout tone="info" title="Đã khôi phục bài đang làm dở">
        Câu trả lời, câu đánh dấu và thời gian đã làm được giữ lại từ lần trước. Bấm “Làm lại từ đầu” nếu muốn làm mới.
      </Callout>
    );
  }
  return null;
}

/** Weakness map: accuracy by skill tag, weakest first. */
export function TagBreakdown({ tags }: { tags: Record<string, { correct: number; total: number }> }) {
  // Tags that mean the same (e.g. grammar.possessive / grammar.possessives) share a label: one row each.
  const byLabel = new Map<string, { correct: number; total: number }>();
  for (const [tag, v] of Object.entries(tags)) {
    const label = tagLabel(tag);
    const row = byLabel.get(label) ?? { correct: 0, total: 0 };
    byLabel.set(label, { correct: row.correct + v.correct, total: row.total + v.total });
  }
  const rows = [...byLabel]
    .map(([tag, v]) => ({ tag, ...v, pct: v.total ? Math.round((100 * v.correct) / v.total) : 0 }))
    .sort((a, b) => a.pct - b.pct || b.total - a.total);
  if (!rows.length) return null;
  return (
    <section aria-labelledby="weakness-map" className="space-y-3 rounded-xl border bg-card p-5">
      <div>
        <h2 id="weakness-map" className="font-semibold">
          Bản đồ điểm mạnh, điểm yếu
        </h2>
        <p className="text-sm text-muted-foreground">
          Tỉ lệ đúng theo từng chủ điểm trong đề, chủ điểm yếu nhất ở trên.
        </p>
      </div>
      <ul className="grid gap-x-8 gap-y-2.5 md:grid-cols-2">
        {rows.map((r) => (
          <li key={r.tag} className="space-y-1">
            <div className="flex justify-between gap-2 text-sm">
              <span>{r.tag}</span>
              <span className="text-muted-foreground tabular-nums">
                {r.correct}/{r.total}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className={cn("h-full rounded-full", r.pct >= 80 ? "bg-sage" : r.pct >= 50 ? "bg-butter" : "bg-blush")}
                style={{ width: `${Math.max(r.pct, 4)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Bottom bar of an exam: progress, then "Nộp bài". With questions left or
 * flagged it asks once before sending.
 */
export function ExamSubmitBar({
  total,
  answered,
  flagged,
  pending,
  graded,
  correct,
  onSubmit,
  onRetry,
}: {
  total: number;
  answered: number;
  flagged: number;
  pending: boolean;
  graded: boolean;
  correct: number;
  onSubmit: () => void;
  onRetry: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const left = total - answered;
  return (
    <div className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {graded
            ? `Đúng ${correct}/${total} câu`
            : `Đã làm ${answered}/${total} câu${flagged ? ` · ${flagged} câu đánh dấu` : ""}`}
        </p>
        {graded ? (
          <Button variant="outline" onClick={onRetry}>
            <RotateCcw aria-hidden /> Làm lại từ đầu
          </Button>
        ) : (
          <Button
            onClick={() =>
              (left > 0 || flagged > 0) && !confirming ? setConfirming(true) : (setConfirming(false), onSubmit())
            }
            disabled={pending}
          >
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            {pending ? "Đang chấm…" : "Nộp bài"}
          </Button>
        )}
      </div>
      {confirming && !graded && (
        <div
          role="alertdialog"
          aria-label="Xác nhận nộp bài"
          className="space-y-3 rounded-lg border border-butter bg-butter-soft p-4 text-sm text-butter-ink"
        >
          <p>
            {left > 0 && `Còn ${left} câu chưa làm. `}
            {flagged > 0 && `Có ${flagged} câu bạn đã đánh dấu để xem lại. `}
            Bạn vẫn muốn nộp bài?
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => {
                setConfirming(false);
                onSubmit();
              }}
            >
              Nộp luôn
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirming(false)}>
              Làm tiếp
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Score card, per-skill bands for a mock, and the weakness map. */
export function ExamResult({ exam, loginHref }: { exam: Exam; loginHref: string }) {
  const { result } = exam;
  if (!result) return null;
  if (!result.ok) {
    return (
      <Callout tone="warning" title="Chưa chấm được bài">
        {result.message}
      </Callout>
    );
  }
  const bands = Object.entries(result.bands);
  return (
    <div className="space-y-4">
      <ScoreSummary result={result} loginHref={loginHref} />
      {bands.length > 1 && (
        <p className="flex flex-wrap gap-2 text-sm">
          {bands.map(([skill, band]) => (
            <span key={skill} className="rounded-full border bg-card px-3 py-1">
              {skill === "listening" ? "Listening" : "Reading"}: band{" "}
              {band.toLocaleString("vi-VN", { minimumFractionDigits: 1 })}
            </span>
          ))}
        </p>
      )}
      {result.saved && result.attempt && (
        <p className="text-sm">
          <Link href={`/attempts?id=${result.attempt}`} className="font-medium underline underline-offset-4">
            Xem lại bài làm này
          </Link>{" "}
          ·{" "}
          <Link href="/tests/history" className="font-medium underline underline-offset-4">
            Lịch sử làm đề
          </Link>
        </p>
      )}
      <TagBreakdown tags={result.tags} />
    </div>
  );
}
