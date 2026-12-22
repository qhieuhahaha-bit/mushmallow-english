import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Check, ClipboardList, Star } from "lucide-react";

import { ProgressRing } from "@/components/dashboard/progress-ring";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getRoadmap, roadmapDays, type PlacedDay } from "@/lib/content/roadmap";
import { getRoadmapProgress, getRoadmapResults, type RoadmapProgress, type RoadmapResults } from "@/lib/learning/roadmap";
import { PROGRAMME_DAYS, weakAreas } from "@/lib/learning/roadmap-core";
import type { Tone } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Lộ trình IELTS 90 ngày",
  description: "90 ngày, 30 phút mỗi ngày: ngữ pháp cho Speaking, từ vựng, collocation và luyện nói.",
};

const TYPE_LABEL: Record<PlacedDay["type"], { label: string; tone: Tone }> = {
  learn: { label: "Học", tone: "sky" },
  vocabulary: { label: "Từ vựng", tone: "sage" },
  review: { label: "Ôn tập", tone: "butter" },
  assessment: { label: "Kiểm tra", tone: "blush" },
  consolidation: { label: "Củng cố", tone: "butter" },
  mock: { label: "Nói thử", tone: "lavender" },
  final: { label: "Cuối khoá", tone: "blush" },
};
const PHASE_TONE: Tone[] = ["sage", "sky", "lavender"];

function Overview({ progress, results }: { progress: RoadmapProgress | null; results: RoadmapResults | null }) {
  const next = progress ? progress.current : 1;
  const day = roadmapDays().find((d) => d.day === (next ?? PROGRAMME_DAYS))!;
  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card className="border-butter bg-butter-soft sm:flex-row sm:items-center sm:gap-6">
        {progress && (
          <ProgressRing size={96} tone="sage" label="Tiến độ lộ trình" value={(100 * progress.completed) / PROGRAMME_DAYS} />
        )}
        <div className="flex-1 space-y-3">
          {next === null ? (
            <p className="text-xl font-semibold">Bạn đã hoàn thành cả 90 ngày.</p>
          ) : (
            <div>
              <p className="text-sm font-medium text-butter-ink">
                Ngày {next} · Giai đoạn {day.phase}
              </p>
              <p lang="en" className="font-serif text-2xl font-semibold">
                {day.titleEn}
              </p>
              <p>{day.goalVi}</p>
            </div>
          )}
          {progress && (
            <p className="text-sm">
              Xong {progress.completed}/{PROGRAMME_DAYS} ngày, còn {PROGRAMME_DAYS - progress.completed} ngày.
            </p>
          )}
          <Button asChild size="lg">
            <Link href={next === null ? "/roadmap/report" : `/roadmap/${next}`}>
              {next === null ? "Xem báo cáo" : "Học bài hôm nay"} <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </Card>
      <Card>
        <ClipboardList className="size-6 text-lavender-ink" aria-hidden />
        <div>
          <h2 className="text-lg font-semibold">Bài kiểm tra đầu vào</h2>
          {results?.placement ? (
            <p>
              Lần gần nhất: {results.placement.score}/{results.placement.max} câu đúng. Các ngày có dấu sao luyện mảng bạn còn
              yếu.
            </p>
          ) : (
            <p>25 câu, khoảng 15 phút. Kết quả cho biết mảng nào nên ưu tiên và là mốc để so sánh sau 90 ngày.</p>
          )}
        </div>
        <Button asChild variant="outline" className="w-fit">
          <Link href="/roadmap/placement">{results?.placement ? "Xem phân tích" : "Làm bài đầu vào"}</Link>
        </Button>
        {results && (
          <Link href="/roadmap/report" className="text-sm font-medium underline underline-offset-4">
            Báo cáo tiến bộ
          </Link>
        )}
      </Card>
    </div>
  );
}

function DayCell({ day, state, weak }: { day: PlacedDay; state: "done" | "current" | "started" | "none"; weak: boolean }) {
  const t = TYPE_LABEL[day.type];
  return (
    <Link
      href={`/roadmap/${day.day}`}
      aria-current={state === "current" ? "step" : undefined}
      className={cn(
        "flex h-full flex-col gap-1.5 rounded-lg border bg-card p-3 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/60",
        state === "done" && "border-sage bg-sage-soft",
        state === "current" && "border-2 border-butter-ink",
      )}
    >
      <span className="flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold">Ngày {day.day}</span>
        <span className="flex items-center gap-1">
          {weak && state !== "done" && <Star className="size-4 fill-butter text-butter-ink" aria-label="Nên ưu tiên" />}
          {state === "done" && <Check className="size-4 text-sage-ink" aria-label="Đã xong" />}
          {state === "started" && <span className="text-xs text-muted-foreground">đang học</span>}
        </span>
      </span>
      <span lang="en" className="leading-snug font-medium">
        {day.titleEn}
      </span>
      <Badge variant={t.tone} className="mt-auto">
        {t.label}
      </Badge>
    </Link>
  );
}

async function Programme() {
  const [progress, results] = await Promise.all([getRoadmapProgress(), getRoadmapResults()]);
  return <ProgrammeView progress={progress} results={results} />;
}

function ProgrammeView({ progress, results }: { progress: RoadmapProgress | null; results: RoadmapResults | null }) {
  const map = getRoadmap();
  const days = roadmapDays();
  const weak = new Set(weakAreas(results?.placement?.areas ?? []).map((a) => a.tag));
  const stateOf = (d: number) => {
    const p = progress?.days.get(d);
    if (p?.completedAt) return "done" as const;
    if (progress?.current === d) return "current" as const;
    return p && (p.steps.length > 0 || p.seconds > 0) ? ("started" as const) : ("none" as const);
  };
  return (
    <div className="space-y-10">
      <Overview progress={progress} results={results} />
      {map.phases.map((phase, i) => (
        <section key={phase.phase} aria-labelledby={`phase-${phase.phase}`} className="space-y-5">
          <div className="space-y-1">
            <Badge variant={PHASE_TONE[i % PHASE_TONE.length]}>Giai đoạn {phase.phase}</Badge>
            <h2 id={`phase-${phase.phase}`} className="text-2xl font-semibold">
              {phase.titleVi}
            </h2>
            <p className="max-w-2xl text-muted-foreground">{phase.goalVi}</p>
          </div>
          {map.weeks
            .filter((w) => phase.weeks.includes(w.week))
            .map((w) => (
              <div key={w.week} className="space-y-2">
                <h3 className="font-semibold">
                  {w.days.length === 7 ? `Tuần ${w.week}` : `Ngày ${w.days[0].day}–${w.days.at(-1)!.day}`}: {w.titleVi}
                </h3>
                <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-7">
                  {days
                    .filter((d) => d.week === w.week)
                    .map((d) => (
                      <li key={d.day}>
                        <DayCell day={d} state={stateOf(d.day)} weak={!!d.area && weak.has(d.area)} />
                      </li>
                    ))}
                </ul>
              </div>
            ))}
        </section>
      ))}
    </div>
  );
}

export default function RoadmapPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="IELTS 90-Day Programme"
        title="Lộ trình IELTS 90 ngày"
        description="Mỗi ngày khoảng 30 phút: ôn tập, ngữ pháp cho Speaking, từ vựng, collocation và luyện nói. Mục tiêu từ band 5.0 lên 6.5–7.0+; kết quả thật còn tuỳ vào việc luyện tập của bạn."
      />
      {/* The plan itself is the same for everyone, so it shows before the learner's progress arrives. */}
      <Suspense fallback={<ProgrammeFallback />}>
        <Programme />
      </Suspense>
    </div>
  );
}

function ProgrammeFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-52 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
