import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BookCheck, Clock3, ListChecks, Target, TrendingDown, TriangleAlert } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { StatTile } from "@/components/dashboard/stat-tile";
import { PageHeader } from "@/components/page-header";
import { ProgrammeCard } from "@/components/roadmap/programme-card";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser, shortName } from "@/lib/auth/dal";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { exerciseHref } from "@/lib/content/exercise-href";
import { getLearnerStats } from "@/lib/learning/progress";
import { getAnalytics } from "@/lib/learning/mistakes";
import { tagLabel } from "@/lib/learning/tag-labels";

export const metadata: Metadata = { title: "Bảng điều khiển" };

async function Welcome() {
  const user = await getCurrentUser();
  if (user && !user.onboarded) {
    return (
      <Callout tone="tip" title={`Chào ${shortName(user)}!`}>
        Bạn chưa chọn lộ trình học.{" "}
        <Link href="/onboarding" className="font-medium underline underline-offset-4">
          Thiết lập ngay
        </Link>{" "}
        để Mushmallow gợi ý bài học phù hợp.
      </Callout>
    );
  }
  return (
    <Callout tone="info" title={user ? `Chào ${shortName(user)}!` : "Bạn đang xem với tư cách khách"}>
      {user
        ? "Số liệu bên dưới lấy từ bài học bạn đã học, bài tập đã nộp và thời gian học trong lộ trình."
        : "Đăng nhập để lưu tiến độ: các ô thống kê bên dưới chỉ hiện số liệu thật của bạn, không có số liệu mẫu."}
    </Callout>
  );
}

async function DailyGoal() {
  const [user, a] = await Promise.all([getCurrentUser(), getAnalytics()]);
  if (!user || !a) {
    return (
      <EmptyState
        icon={Target}
        title="Chưa đặt mục tiêu"
        description="Đăng nhập để đặt số phút học mỗi ngày và theo dõi tiến độ tại đây."
      />
    );
  }
  const pct = Math.min(100, Math.round((100 * a.todayMinutes) / Math.max(a.targetMinutes, 1)));
  const max = Math.max(...a.week.map((d) => d.minutes), a.targetMinutes);
  return (
    <Card className="gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-butter-soft text-butter-ink">
          <Target className="size-5" aria-hidden />
        </span>
        <div>
          <p className="font-semibold">
            Hôm nay: {a.todayMinutes}/{a.targetMinutes} phút
            {pct >= 100 && " · Đạt mục tiêu!"}
          </p>
          <p className="text-sm text-muted-foreground">
            Tính từ lộ trình 90 ngày, bài tập, đề kiểm tra và trò chơi.
          </p>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label="Tiến độ mục tiêu hôm nay"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-butter-ink/70" style={{ width: `${pct}%` }} />
      </div>
      <ul aria-label="Số phút học 7 ngày gần nhất" className="flex h-20 items-end gap-2">
        {a.week.map((d) => (
          <li key={d.day} className="flex flex-1 flex-col items-center gap-1">
            <div
              className="w-full rounded-t bg-sky-ink/60"
              style={{ height: `${Math.max(4, (60 * d.minutes) / max)}px` }}
              title={`${d.day}: ${d.minutes} phút`}
            />
            <span className="text-[10px] text-muted-foreground">{d.day.slice(8)}</span>
          </li>
        ))}
      </ul>
      <Button asChild variant="outline" size="sm" className="w-fit">
        <Link href="/settings">Đổi mục tiêu</Link>
      </Button>
    </Card>
  );
}

async function Focus() {
  const a = await getAnalytics();
  if (!a) {
    return (
      <EmptyState
        icon={TrendingDown}
        title="Chưa có gợi ý"
        description="Đăng nhập và làm vài bài tập, Mushmallow sẽ chỉ ra chủ điểm còn yếu và gợi ý bài tiếp theo."
      />
    );
  }
  return (
    <Card className="gap-4">
      <div className="flex flex-wrap gap-2 text-sm">
        <Button asChild variant={a.dueMistakes ? "default" : "outline"} size="sm">
          <Link href="/mistakes">Sổ lỗi sai: {a.dueMistakes} câu đến hạn</Link>
        </Button>
        <Button asChild variant={a.dueCards ? "default" : "outline"} size="sm">
          <Link href="/review">Flashcard: {a.dueCards} thẻ đến hạn</Link>
        </Button>
      </div>
      {a.weak.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Chưa phát hiện chủ điểm yếu. Cần ít nhất 3 câu mỗi chủ điểm để đánh giá; làm thêm bài tập nhé.
        </p>
      ) : (
        <>
          <div>
            <h3 className="font-semibold">Chủ điểm còn yếu</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {a.weak.slice(0, 5).map((w) => (
                <li key={w.tag} className="flex justify-between gap-3">
                  <span>{tagLabel(w.tag)}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {w.correct}/{w.answered} đúng ({w.accuracy}%)
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">Nên làm tiếp</h3>
            {a.recommendations.length === 0 ? (
              <p className="mt-1 text-sm text-muted-foreground">Bạn đã làm hết các bài luyện cho những chủ điểm này.</p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm">
                {a.recommendations.map((r) => (
                  <li key={r.slug}>
                    <Link href={exerciseHref(r.slug) ?? "/roadmap"} className="font-medium underline underline-offset-4">
                      {r.title}
                    </Link>
                    <span className="block text-muted-foreground">Luyện: {tagLabel(r.tag)} ({r.accuracy}%)</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[84px] w-full" />
      ))}
    </div>
  );
}

function formatMinutes(seconds: number) {
  const minutes = Math.round(seconds / 60);
  return minutes < 60
    ? { value: minutes, unit: "phút" }
    : { value: (minutes / 60).toLocaleString("vi-VN", { maximumFractionDigits: 1 }), unit: "giờ" };
}

async function Stats() {
  const stats = await getLearnerStats();
  const time = stats && stats.studySeconds > 0 ? formatMinutes(stats.studySeconds) : null;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatTile icon={Clock3} label="Thời gian học" value={time?.value ?? null} unit={time?.unit} tone="sky" />
      <StatTile
        icon={BookCheck}
        label="Bài học đã học xong"
        value={stats ? stats.lessonsCompleted : null}
        unit={stats ? "bài" : undefined}
        tone="sage"
      />
      <StatTile
        icon={ListChecks}
        label="Bài tập đã nộp"
        value={stats ? stats.attempts : null}
        unit={stats ? "lần" : undefined}
        hint={
          stats?.averageScore != null
            ? `Điểm trung bình ${stats.averageScore.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}/10`
            : undefined
        }
        tone="lavender"
      />
      <StatTile
        icon={TriangleAlert}
        label="Câu sai cần ôn"
        value={stats ? stats.openMistakes : null}
        unit={stats ? "câu" : undefined}
        tone="blush"
      />
    </div>
  );
}

async function Recent() {
  const stats = await getLearnerStats();
  if (!stats || stats.recent.length === 0) {
    return (
      <EmptyState
        icon={TrendingDown}
        title="Chưa có bài làm nào"
        description={
          stats
            ? "Làm một bài tập để xem điểm gần đây ở đây."
            : "Đăng nhập rồi làm bài tập để xem điểm gần đây ở đây."
        }
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/foundation/6/exercises">Làm bài tập lớp 6</Link>
          </Button>
        }
      />
    );
  }
  return (
    <Card className="gap-0 p-0">
      <ul className="divide-y">
        {stats.recent.map((a) => {
          const href = exerciseHref(a.exerciseSlug);
          return (
            <li key={a.submittedAt} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                {href ? (
                  <Link href={href} className="font-medium hover:underline">
                    {a.title}
                  </Link>
                ) : (
                  <span className="font-medium">{a.title}</span>
                )}
                <p className="text-xs text-muted-foreground">
                  {new Date(a.submittedAt).toLocaleString("vi-VN", {
                    dateStyle: "short",
                    timeStyle: "short",
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
                </p>
              </div>
              <span className="shrink-0 font-semibold tabular-nums">
                {a.scaled == null ? "–" : `${a.scaled.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}/10`}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Bảng điều khiển"
        title="Chào mừng đến với Mushmallow English"
        description="Theo dõi tiến độ, mục tiêu mỗi ngày và bài học tiếp theo ở đây."
      />

      <section aria-label="Lộ trình IELTS 90 ngày">
        <Suspense fallback={<Skeleton className="h-80 w-full" />}>
          <ProgrammeCard />
        </Suspense>
      </section>

      <Suspense fallback={<Skeleton className="h-20 w-full" />}>
        <Welcome />
      </Suspense>

      <section aria-labelledby="stats" className="space-y-3">
        <h2 id="stats" className="text-xl font-semibold">
          Tổng quan học tập
        </h2>
        <Suspense fallback={<StatsSkeleton />}>
          <Stats />
        </Suspense>
      </section>

      <section aria-labelledby="start" className="space-y-3">
        <h2 id="start" className="text-xl font-semibold">
          Bắt đầu học
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-sage bg-sage-soft">
            <CardHeader>
              <CardTitle>English Foundation: Lớp 6</CardTitle>
              <CardDescription className="text-foreground/80">
                Lớp được ưu tiên biên soạn đầu tiên: phát âm IPA, ngữ pháp, từ vựng theo chủ đề Global Success.
              </CardDescription>
            </CardHeader>
            <Button asChild variant="outline" className="w-fit">
              <Link href="/foundation/6">
                Xem lớp 6 <ArrowRight aria-hidden />
              </Link>
            </Button>
          </Card>
          <Card className="border-sky bg-sky-soft">
            <CardHeader>
              <CardTitle>IELTS Academy: Beginner</CardTitle>
              <CardDescription className="text-foreground/80">
                Band 0 – 4.5: làm quen IPA, ngữ pháp nền, từ vựng thông dụng và định dạng đề IELTS.
              </CardDescription>
            </CardHeader>
            <Button asChild variant="outline" className="w-fit">
              <Link href="/ielts/beginner">
                Xem cấp Beginner <ArrowRight aria-hidden />
              </Link>
            </Button>
          </Card>
        </div>
      </section>

      <section aria-labelledby="focus" className="space-y-3">
        <h2 id="focus" className="text-xl font-semibold">
          Nên ôn gì hôm nay
        </h2>
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <Focus />
        </Suspense>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="goal" className="space-y-3">
          <h2 id="goal" className="text-xl font-semibold">
            Mục tiêu hôm nay
          </h2>
          <Suspense fallback={<Skeleton className="h-40 w-full" />}>
            <DailyGoal />
          </Suspense>
        </section>
        <section aria-labelledby="weak" className="space-y-3">
          <h2 id="weak" className="text-xl font-semibold">
            Bài làm gần đây
          </h2>
          <Suspense fallback={<Skeleton className="h-40 w-full" />}>
            <Recent />
          </Suspense>
        </section>
      </div>
    </div>
  );
}
