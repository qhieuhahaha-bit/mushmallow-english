import Link from "next/link";
import { ArrowRight, Check, Circle, Flame } from "lucide-react";

import { ProgressRing } from "@/components/dashboard/progress-ring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth/dal";
import { findDay, getRoadmap } from "@/lib/content/roadmap";
import { getRoadmapProgress, getRoadmapResults } from "@/lib/learning/roadmap";
import { PROGRAMME_DAYS, stepsOf } from "@/lib/learning/roadmap-core";

/** Where the learner is in the 90 days, and the way into today's lesson. */
export async function ProgrammeCard() {
  const [user, progress, results] = await Promise.all([getCurrentUser(), getRoadmapProgress(), getRoadmapResults()]);
  const number = progress ? progress.current : 1;
  const day = number === null ? null : findDay(number)!;
  const phase = day && getRoadmap().phases.find((p) => p.phase === day.phase)!;
  const done = new Set(number === null ? [] : progress?.days.get(number)?.steps);
  const completed = progress?.completed ?? 0;
  const placement = results?.placement;

  const facts: { label: string; value: React.ReactNode }[] = [
    { label: "Đã học", value: `${completed} ngày` },
    { label: "Còn lại", value: `${PROGRAMME_DAYS - completed} ngày` },
    {
      label: "Band mục tiêu",
      value:
        user?.targetBand != null ? (
          user.targetBand.toLocaleString("vi-VN", { minimumFractionDigits: 1 })
        ) : (
          <Link href="/settings" className="underline underline-offset-4">
            Chưa đặt
          </Link>
        ),
    },
    {
      label: "Bài đầu vào",
      value: (
        <Link href="/roadmap/placement" className="underline underline-offset-4">
          {placement ? `${placement.score}/${placement.max} câu` : "Chưa làm"}
        </Link>
      ),
    },
  ];

  return (
    <Card className="gap-6 border-butter bg-butter-soft p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-5">
        <ProgressRing size={96} tone="sage" label="Tiến độ lộ trình 90 ngày" value={(100 * completed) / PROGRAMME_DAYS} />
        <div className="min-w-0 flex-1 basis-60 space-y-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-butter-ink">
            {day ? `Ngày ${day.day}/${PROGRAMME_DAYS} · Giai đoạn ${phase!.phase}: ${phase!.titleVi}` : "Lộ trình IELTS 90 ngày"}
            {progress && progress.streak > 0 && (
              <Badge variant="blush">
                <Flame aria-hidden /> {progress.streak} ngày liên tiếp
              </Badge>
            )}
          </p>
          <p lang={day ? "en" : undefined} className="font-serif text-2xl leading-tight font-semibold sm:text-3xl">
            {day ? day.titleEn : "Bạn đã hoàn thành cả 90 ngày"}
          </p>
          {day && <p>{day.goalVi}</p>}
        </div>
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link href={day ? `/roadmap/${day.day}` : "/roadmap/report"}>
            {day ? "Bắt đầu bài học hôm nay" : "Xem báo cáo tiến bộ"} <ArrowRight aria-hidden />
          </Link>
        </Button>
      </div>
      <div className="grid gap-5 border-t border-butter pt-5 md:grid-cols-2">
        {day && (
          <div className="space-y-2">
            <h3 className="font-semibold">Việc hôm nay</h3>
            <ul className="space-y-1.5">
              {stepsOf(day).map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  {done.has(s.id) ? (
                    <Check className="size-4 text-sage-ink" aria-label="Đã xong" />
                  ) : (
                    <Circle className="size-4 text-muted-foreground" aria-label="Chưa xong" />
                  )}
                  <span className="flex-1">{s.title}</span>
                  <span className="text-sm text-foreground/75">{s.minutes} phút</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <dl className="grid content-start gap-x-6 gap-y-3 [grid-template-columns:repeat(2,minmax(0,1fr))]">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-sm text-foreground/75">{f.label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{f.value}</dd>
            </div>
          ))}
          <div className="col-span-2">
            <Link href="/roadmap" className="text-sm font-medium underline underline-offset-4">
              Xem toàn bộ lộ trình
            </Link>
          </div>
        </dl>
      </div>
    </Card>
  );
}
