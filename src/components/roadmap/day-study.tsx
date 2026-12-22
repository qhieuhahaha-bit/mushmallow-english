"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { ArrowRight, Check, ChevronDown, CirclePause, CirclePlay, PartyPopper } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { ExerciseRunner } from "@/components/exercise/exercise-runner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FlashcardDeck } from "@/components/vocab/flashcard-deck";
import type { PublicQuestion } from "@/lib/content/repository";
import { setLessonCompleted } from "@/lib/learning/actions";
import { logRoadmapDay } from "@/lib/learning/roadmap-actions";
import { PROGRAMME_DAYS, type StepId, type StepInfo } from "@/lib/learning/roadmap-core";
import type { StudioPrompt } from "@/lib/speaking/prompt";
import type { FlashcardItem } from "@/lib/learning/vocab";
import { cn } from "@/lib/utils";

import { DueCards } from "./due-cards";
import { ParaphraseTask } from "./paraphrase-task";
import { SpeakingStep } from "./speaking-step";
import { clock, useStudyTimer } from "./use-study-timer";

export interface DayContent {
  day: number;
  steps: StepInfo[];
  lessonSlug: string | null;
  quiz: { slug: string; title: string; instructions?: string; questions: PublicQuestion[] } | null;
  words: FlashcardItem[];
  collocations: FlashcardItem[];
  paraphrase: { en: string; sample: string; noteVi: string }[];
  speaking: { prompts: StudioPrompt[]; tip: string } | null;
}

export interface DayState {
  steps: string[];
  seconds: number;
  completed: boolean;
}

/**
 * One study day: steps opened one at a time, a timer that can be paused, and
 * progress saved after every step. Nothing has to be finished in one go.
 */
export function DayStudy({
  content: c,
  signedIn,
  initial,
  lesson,
  errors,
}: {
  content: DayContent;
  signedIn: boolean;
  initial: DayState;
  /** Rendered on the server. */
  lesson?: React.ReactNode;
  errors?: React.ReactNode;
}) {
  const pathname = usePathname();
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set(initial.steps));
  const [open, setOpen] = useState<StepId | null>(null);
  const [opened, setOpened] = useState<ReadonlySet<StepId>>(new Set());
  const [completed, setCompleted] = useState(initial.completed);
  const [finishing, setFinishing] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const log = useCallback(
    async (entry: Omit<Parameters<typeof logRoadmapDay>[0], "day">) => {
      if (!signedIn) return true;
      const ok = await logRoadmapDay({ day: c.day, ...entry }).catch(() => false);
      setSaveFailed(!ok);
      return ok;
    },
    [c.day, signedIn],
  );
  const saveTime = useCallback((seconds: number) => log({ seconds }), [log]);
  const timer = useStudyTimer(initial.seconds, saveTime);

  const show = (id: StepId | null) => {
    setOpen(id);
    if (!id) return;
    setOpened((s) => new Set(s).add(id));
    timer.setRunning(true);
    // Wait for the previous step to fold before scrolling to this one.
    requestAnimationFrame(() => document.getElementById(`step-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const tick = (id: StepId, value = true) => {
    if (done.has(id) === value) return;
    setDone((s) => {
      const next = new Set(s);
      if (value) next.add(id);
      else next.delete(id);
      return next;
    });
    void log({ step: id, done: value });
    if (id === "grammar" && value && c.lessonSlug && signedIn) void setLessonCompleted(c.lessonSlug, true).catch(() => {});
  };

  const left = c.steps.filter((s) => !done.has(s.id));
  const firstLeft = left[0]?.id ?? null;
  const totalMinutes = c.steps.reduce((n, s) => n + s.minutes, 0);

  const finish = async () => {
    setFinishing(true);
    const ok = await log({ complete: true });
    setFinishing(false);
    if (!ok) return;
    timer.setRunning(false);
    setOpen(null);
    setCompleted(true);
  };

  const body = (id: StepId) => {
    const onFinish = () => tick(id);
    const keyboard = open === id;
    switch (id) {
      case "review":
        return <DueCards keyboard={keyboard} onFinish={onFinish} />;
      case "grammar":
        return lesson;
      case "errors":
        return errors;
      case "vocabulary":
      case "revise_words":
        return <FlashcardDeck items={c.words} keyboard={keyboard} onFinish={onFinish} />;
      case "collocations":
      case "revise_collocations":
        return <FlashcardDeck items={c.collocations} keyboard={keyboard} onFinish={onFinish} />;
      case "quiz":
        return (
          c.quiz && (
            <div className="space-y-4">
              {c.quiz.instructions && <p className="text-muted-foreground">{c.quiz.instructions}</p>}
              <ExerciseRunner slug={c.quiz.slug} questions={c.quiz.questions} onGraded={(r) => r && tick(id)} />
            </div>
          )
        );
      case "writing":
        return <ParaphraseTask items={c.paraphrase} />;
      case "speaking":
        return c.speaking && <SpeakingStep prompts={c.speaking.prompts} tip={c.speaking.tip} onDone={onFinish} />;
    }
  };

  return (
    <div className="space-y-5">
      {!signedIn && (
        <Callout tone="info" title="Bạn đang học thử">
          Bạn học được mọi bước, nhưng tiến độ và thời gian không được lưu.{" "}
          <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="font-medium underline underline-offset-4">
            Đăng nhập
          </Link>{" "}
          để lưu lại.
        </Callout>
      )}
      {saveFailed && (
        <Callout tone="warning" title="Chưa lưu được tiến độ">
          Bạn cứ học tiếp. Hãy kiểm tra mạng, rồi đánh dấu lại bước vừa xong.
        </Callout>
      )}

      <div className="sticky top-16 z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border bg-card/95 p-3 shadow-sm backdrop-blur">
        <p className="text-sm">
          <span className="text-lg font-semibold tabular-nums">{clock(timer.seconds)}</span>{" "}
          <span className="text-muted-foreground">
            / khoảng {totalMinutes} phút · xong {c.steps.length - left.length}/{c.steps.length} bước
          </span>
        </p>
        {timer.running ? (
          <Button variant="outline" size="sm" onClick={() => timer.setRunning(false)}>
            <CirclePause aria-hidden /> Tạm dừng
          </Button>
        ) : (
          <Button size="sm" onClick={() => (open ? timer.setRunning(true) : show(firstLeft ?? c.steps[0].id))}>
            <CirclePlay aria-hidden /> {timer.seconds > 0 || done.size > 0 ? "Học tiếp" : "Bắt đầu học"}
          </Button>
        )}
      </div>

      <ol className="space-y-3">
        {c.steps.map((s, i) => {
          const isOpen = open === s.id;
          const isDone = done.has(s.id);
          const next = c.steps.slice(i + 1).find((x) => !done.has(x.id));
          return (
            <li key={s.id} id={`step-${s.id}`} className="scroll-mt-36 rounded-xl border bg-card">
              <div className="flex items-center gap-3 p-3 sm:p-4">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={`Đã xong: ${s.title}`}
                  onClick={() => tick(s.id, !isDone)}
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                    isDone ? "border-sage bg-sage text-[#2f2a26]" : "hover:bg-accent",
                  )}
                >
                  {isDone ? <Check className="size-4" aria-hidden /> : i + 1}
                </button>
                <h2 className="min-w-0 flex-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`panel-${s.id}`}
                    onClick={() => show(isOpen ? null : s.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
                  >
                    <span>
                      <span className="block text-lg font-semibold">{s.title}</span>
                      <span className="block text-sm font-normal text-muted-foreground">khoảng {s.minutes} phút</span>
                    </span>
                    <ChevronDown className={cn("size-5 shrink-0 transition-transform", isOpen && "rotate-180")} aria-hidden />
                  </button>
                </h2>
              </div>
              {/* Kept mounted once opened, so answers survive switching steps. */}
              <div id={`panel-${s.id}`} hidden={!isOpen} className="space-y-6 border-t p-4 sm:p-5">
                {opened.has(s.id) && (
                  <>
                    {body(s.id)}
                    <div className="flex justify-end">
                      <Button
                        variant={isDone ? "default" : "outline"}
                        onClick={() => {
                          tick(s.id);
                          show(next?.id ?? null);
                        }}
                      >
                        {next ? (isDone ? `Tiếp: ${next.title}` : "Đánh dấu xong, sang bước tiếp") : isDone ? "Đóng bước này" : "Đánh dấu xong"}
                        {next && <ArrowRight aria-hidden />}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {completed ? (
        <Card className="items-center border-sage bg-sage-soft text-center" role="status">
          <PartyPopper className="size-8 text-sage-ink" aria-hidden />
          <p className="font-serif text-2xl font-semibold">Bạn đã hoàn thành ngày {c.day}</p>
          <p>
            {signedIn ? `Thời gian học đã ghi: ${Math.max(1, Math.round(timer.seconds / 60))} phút.` : "Đăng nhập để lưu kết quả này."}
          </p>
          <Button asChild>
            {c.day < PROGRAMME_DAYS ? (
              <Link href={`/roadmap/${c.day + 1}`}>
                Ngày {c.day + 1} <ArrowRight aria-hidden />
              </Link>
            ) : (
              <Link href="/roadmap/report">
                Xem báo cáo tiến bộ <ArrowRight aria-hidden />
              </Link>
            )}
          </Button>
        </Card>
      ) : (
        <Card className="sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {left.length === 0
              ? "Bạn đã xong mọi bước của ngày hôm nay."
              : `Còn ${left.length} bước. Bạn có thể dừng và quay lại sau, hoặc kết thúc ngày luôn nếu đã học đủ.`}
          </p>
          <Button onClick={finish} disabled={finishing} variant={left.length === 0 ? "default" : "outline"}>
            {finishing ? "Đang lưu…" : `Hoàn thành ngày ${c.day}`}
          </Button>
        </Card>
      )}
    </div>
  );
}
