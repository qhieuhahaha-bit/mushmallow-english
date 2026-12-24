"use client";

import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";

import { ExamClock } from "@/components/exam/exam-parts";
import { useIsClient } from "@/components/exam/use-exam";
import { Button } from "@/components/ui/button";

/** One clock for a whole paper. The start time stays in the browser, so a reload does not stop it. */
export function SittingClock(props: { id: string; minutes: number }) {
  return useIsClient() ? <Clock {...props} /> : <div className="h-14 rounded-xl border bg-card" />;
}

function Clock({ id, minutes }: { id: string; minutes: number }) {
  const key = `mm-clock:${id}`;
  const [startedAt, setStartedAt] = useState<number | null>(() => {
    try {
      return Number(window.localStorage.getItem(key)) || null;
    } catch {
      return null;
    }
  });
  const [over, setOver] = useState(false);

  const begin = () => {
    const now = Date.now();
    try {
      window.localStorage.setItem(key, String(now));
    } catch {
      // Storage blocked: the clock still runs until the page is closed.
    }
    setOver(false);
    setStartedAt(now);
  };

  return (
    <div className="sticky top-16 z-20 flex flex-wrap items-center gap-3 rounded-xl border bg-card/95 p-3 backdrop-blur">
      {startedAt === null ? (
        <>
          <Button size="sm" onClick={begin}>
            <Play aria-hidden /> Bắt đầu tính giờ {minutes} phút
          </Button>
          <p className="text-sm text-muted-foreground">Đồng hồ chỉ chạy khi bạn bấm.</p>
        </>
      ) : (
        <>
          <ExamClock key={startedAt} endsAt={startedAt + minutes * 60_000} stopped={false} onTimeUp={() => setOver(true)} />
          <Button size="sm" variant="ghost" onClick={begin}>
            <RotateCcw aria-hidden /> Tính lại giờ
          </Button>
          {over && (
            <p role="status" className="text-sm font-medium text-blush-ink">
              Hết giờ. Hãy dừng ở đây và gửi bài để có band sát với thi thật.
            </p>
          )}
        </>
      )}
    </div>
  );
}
