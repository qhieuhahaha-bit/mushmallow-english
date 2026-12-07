"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

import { cn } from "@/lib/utils";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * Suggested-time countdown. It keeps counting after time is up (practice, not
 * an exam: the Test Center in Phase 5 enforces time limits) and stops when
 * `stopped` becomes true.
 */
export function Countdown({ minutes, stopped }: { minutes: number; stopped: boolean }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (stopped) return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [stopped]);

  const left = minutes * 60 - elapsed;
  const over = left < 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium tabular-nums",
        over
          ? "border-blush bg-blush-soft text-blush-ink"
          : left <= 60
            ? "border-butter bg-butter-soft text-butter-ink"
            : "bg-card",
      )}
      role="timer"
      aria-label={over ? `Quá giờ gợi ý ${mmss(-left)}` : `Còn ${mmss(left)}`}
    >
      <Timer className="size-4" aria-hidden />
      {over ? `Quá giờ ${mmss(-left)}` : `Còn ${mmss(left)}`}
      {stopped && " · đã dừng"}
    </span>
  );
}
