"use client";

import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";

import { useToday } from "@/lib/day";
import { ALL_GOALS_POINTS, countPoints, countsOn, DAILY_GOALS, goalsReached } from "@/lib/goals";
import { cn } from "@/lib/utils";
import type { ProgressState } from "@/types/progress";

export function DailyGoals({ progress }: { progress: ProgressState | null }) {
  const today = useToday();
  const counts = progress && today ? countsOn(progress, today) : null;
  const allDone = progress && today && goalsReached(progress, today) === DAILY_GOALS.length;
  return (
    <section aria-labelledby="daily-goals" className="rounded-xl border bg-card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="daily-goals" className="text-xl font-semibold">
          Nhiệm vụ hôm nay
        </h2>
        <p>
          <span className="text-xl font-bold text-primary tabular-nums">
            {progress ? countPoints(progress).toLocaleString("vi-VN") : "–"}
          </span>{" "}
          <span className="text-sm text-muted-foreground">điểm tích lũy</span>
        </p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-3">
        {DAILY_GOALS.map(({ kind, title, target, href }) => {
          const value = Math.min(target, counts?.[kind] ?? 0);
          const done = value === target;
          return (
            <li key={kind}>
              <Link
                href={href}
                className={cn(
                  "block h-full rounded-lg border p-3 transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  done && "border-primary bg-accent text-accent-foreground",
                )}
              >
                <span className="flex items-center justify-between gap-2 font-medium">
                  {title}
                  {done ? (
                    <Check className="size-5 shrink-0" aria-hidden />
                  ) : (
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  )}
                </span>
                <span className="mt-2 flex items-center gap-3 text-sm tabular-nums">
                  <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                    <span
                      className="block h-full rounded-full bg-primary transition-[width]"
                      style={{ width: `${(value / target) * 100}%` }}
                    />
                  </span>
                  {counts ? `${value}/${target}` : "–"}
                  {done && <span className="sr-only">Đã xong</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">
        {allDone
          ? `Đã xong cả ba, bạn được thêm ${ALL_GOALS_POINTS} điểm. Hẹn gặp lại ngày mai!`
          : `Xong cả ba để được thêm ${ALL_GOALS_POINTS} điểm.`}
      </p>
    </section>
  );
}
