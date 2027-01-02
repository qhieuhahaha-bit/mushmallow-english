"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { GridMark } from "@/components/chinese/grid-mark";
import { Badges } from "@/components/dashboard/badges";
import { DailyGoals } from "@/components/dashboard/daily-goals";
import { MushroomCard } from "@/components/dashboard/mushroom-card";
import { StoryCard } from "@/components/dashboard/story-card";
import { GuideLink } from "@/components/handbook/guide-link";
import { Button } from "@/components/ui/button";
import { STAGES } from "@/data/levels";
import { useToday } from "@/lib/day";
import { countDue, countKnown, countStreak, nextStep, stageProgress, useProgress } from "@/lib/progress";
import type { UnitOutline } from "@/types/content";
import type { StoryOutline } from "@/types/story";
import type { ProgressState } from "@/types/progress";

const format = (n: number) => n.toLocaleString("vi-VN");

function ContinueCard({ progress, units }: { progress: ProgressState | null; units: UnitOutline[] }) {
  const step = progress && nextStep(progress, units);
  const started = progress !== null && progress.lastPath !== null;
  return (
    <section
      aria-label="Bài học tiếp theo"
      className="flex min-h-44 flex-wrap items-center gap-x-6 gap-y-4 rounded-xl bg-primary p-6 text-primary-foreground"
    >
      {step && (
        <>
          <GridMark char={step.mark} className="size-24" />
          <div className="min-w-48 flex-1">
            <p>{started ? "Học tiếp" : "Bắt đầu từ đây"}</p>
            <h2 className="text-2xl font-bold">{step.title}</h2>
            <p>{step.summary}</p>
          </div>
          <Button asChild size="lg" className="bg-card text-card-foreground hover:bg-card/90 max-sm:w-full">
            <Link href={step.href}>
              {started ? "Học tiếp" : "Bắt đầu"} <ArrowRight />
            </Link>
          </Button>
        </>
      )}
    </section>
  );
}

function Stats({ progress }: { progress: ProgressState | null }) {
  const today = useToday();
  const ready = progress !== null && today !== null;
  const stats = [
    { label: "Từ đã thuộc", value: ready ? countKnown(progress) : null },
    { label: "Từ cần ôn hôm nay", value: ready ? countDue(progress, today) : null },
    { label: "Ngày học liên tiếp", value: ready ? countStreak(progress.activeDays, today) : null },
  ];
  return (
    <dl className="grid grid-cols-3 divide-x rounded-xl border bg-card">
      {stats.map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse justify-end gap-1 px-3 py-4 sm:px-6">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-3xl font-bold tabular-nums">{value === null ? "–" : format(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Path({ progress }: { progress: ProgressState | null }) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Lộ trình đến HSK 9</h2>
      <ol className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6">
        {STAGES.map((stage) => {
          const state = progress && stageProgress(progress, stage);
          const percent = state && state.total > 0 ? Math.min(100, (state.done / state.total) * 100) : 0;
          return (
            <li key={stage.id}>
              <Link
                href={stage.href}
                className="block rounded-lg outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/60"
              >
                <span
                  role="progressbar"
                  aria-label={`Tiến độ ${stage.title}`}
                  aria-valuenow={Math.round(percent)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mb-3 block h-3 overflow-hidden rounded-full bg-border"
                >
                  <span
                    className="block h-full rounded-full bg-primary transition-[width]"
                    style={{ width: `${percent}%` }}
                  />
                </span>
                <GridMark char={stage.mark} className="mb-2 size-12 sm:size-16" />
                <span className="block text-sm font-semibold sm:text-base">{stage.title}</span>
                <span className="block text-xs text-muted-foreground tabular-nums sm:text-sm">
                  {state ? `${format(state.done)}/${format(state.total)} ${state.unit}` : "–"}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Dashboard({ units, chapters }: { units: UnitOutline[]; chapters: StoryOutline[] }) {
  const progress = useProgress();
  return (
    <div className="grid gap-6">
      <ContinueCard progress={progress} units={units} />
      {progress && progress.lastPath === null && (
        <GuideLink
          href="/kiem-tra-dau-vao"
          guide={{
            title: "Đã học một ít rồi?",
            mark: "测",
            summary: "Làm bài kiểm tra đầu vào để biết nên bắt đầu từ HSK mấy.",
          }}
        />
      )}
      <MushroomCard progress={progress} />
      <DailyGoals progress={progress} />
      <StoryCard progress={progress} chapters={chapters} />
      <GuideLink
        href="/cam-nang"
        guide={{
          title: "Cẩm nang",
          mark: "典",
          summary: "Từ dễ nhầm, lỗi hay mắc, mẹo Hán Việt, mẫu câu giao tiếp, thành ngữ và văn hóa.",
        }}
      />
      <GuideLink
        href="/tra-tu"
        guide={{
          title: "Tra từ",
          mark: "查",
          summary: "Gõ chữ Hán, pinyin hoặc tiếng Việt để xem nghĩa, câu ví dụ và bài dạy từ đó.",
        }}
      />
      <Stats progress={progress} />
      <div className="mt-4 grid gap-10">
        <Path progress={progress} />
        <Badges progress={progress} />
      </div>
    </div>
  );
}
