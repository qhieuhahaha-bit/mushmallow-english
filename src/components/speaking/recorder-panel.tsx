"use client";

import { Loader2, Mic, Pause, Play, RotateCcw, Square } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { clockText, type AnswerCapture } from "./use-answer-capture";
import type { CaptureMethod } from "./use-capabilities";

const STATUS: Record<AnswerCapture["state"], string> = {
  idle: "Sẵn sàng",
  starting: "Đang mở micro…",
  recording: "Đang ghi",
  paused: "Đang tạm dừng",
  processing: "Đang chuyển thành văn bản…",
  done: "Đã ghi xong",
};

/** Record, pause, resume, stop, replay, record again. */
export function RecorderPanel({ capture: c, method, limit }: { capture: AnswerCapture; method: CaptureMethod; limit?: number }) {
  if (method === "none") {
    return <p className="text-sm text-muted-foreground">Trình duyệt này không ghi âm được. Bạn gõ câu trả lời vào ô bên dưới nhé.</p>;
  }
  const verb = method === "dictate" ? "nói" : "ghi âm";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="flex items-center gap-2" role="status">
          <span
            className={cn(
              "size-3 rounded-full",
              c.state === "recording" ? "bg-destructive motion-safe:animate-pulse" : c.state === "paused" ? "bg-butter" : "bg-muted-foreground/40",
            )}
            aria-hidden
          />
          {STATUS[c.state]}
        </p>
        <p className="text-2xl font-semibold tabular-nums" aria-label="Thời lượng">
          {clockText(c.seconds)}
          {limit && <span className="text-base font-normal text-muted-foreground"> / {clockText(limit)}</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          {(c.state === "idle" || c.state === "starting") && (
            <Button type="button" onClick={c.start} disabled={c.state === "starting"}>
              <Mic aria-hidden /> Bắt đầu {verb}
            </Button>
          )}
          {c.state === "recording" && (
            <Button type="button" variant="outline" onClick={c.pause}>
              <Pause aria-hidden /> Tạm dừng
            </Button>
          )}
          {c.state === "paused" && (
            <Button type="button" variant="outline" onClick={c.resume}>
              <Play aria-hidden /> Nói tiếp
            </Button>
          )}
          {(c.state === "recording" || c.state === "paused") && (
            <Button type="button" onClick={() => void c.stop()}>
              <Square aria-hidden /> Dừng
            </Button>
          )}
          {c.state === "processing" && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {c.state === "done" && (
            <Button type="button" variant="outline" onClick={c.start}>
              <RotateCcw aria-hidden /> {method === "dictate" ? "Nói lại" : "Ghi lại"}
            </Button>
          )}
        </div>
      </div>
      {c.capture?.url && <audio controls src={c.capture.url} className="w-full max-w-lg" aria-label="Nghe lại bản ghi" />}
      {(c.state === "recording" || c.state === "paused") && c.live && (
        <p lang="en" className="rounded-lg bg-muted/60 p-3 text-muted-foreground" aria-label="Văn bản đang nhận dạng">
          {c.live}
        </p>
      )}
      {c.error && (
        <Callout tone="warning" title={c.error.title}>
          <ol className="list-decimal space-y-1 pl-5">
            {c.error.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </Callout>
      )}
      {c.capture?.problem && (
        <p role="alert" className="text-sm">
          {c.capture.problem}
        </p>
      )}
    </div>
  );
}
