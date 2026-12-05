import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BookCheck, Clock3, Flame, Library, Target, TrendingDown } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { StatTile } from "@/components/dashboard/stat-tile";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser, shortName } from "@/lib/auth/dal";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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
      Chưa có dữ liệu học tập nên các ô thống kê bên dưới đang trống (không hiển thị số liệu giả). Tiến độ bài học được
      ghi lại từ Phase 3; thống kê chi tiết có ở Phase 8.
    </Callout>
  );
}

async function DailyGoal() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <EmptyState
        icon={Target}
        title="Chưa đặt mục tiêu"
        description="Đăng nhập để đặt số phút học mỗi ngày và theo dõi tiến độ tại đây."
      />
    );
  }
  return (
    <Card className="gap-3">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-butter-soft text-butter-ink">
          <Target className="size-5" aria-hidden />
        </span>
        <div>
          <p className="font-semibold">Mục tiêu: {user.dailyGoalMinutes} phút mỗi ngày</p>
          <p className="text-sm text-muted-foreground">Thời gian học hôm nay sẽ được tính từ Phase 3.</p>
        </div>
      </div>
      <Button asChild variant="outline" size="sm" className="w-fit">
        <Link href="/settings">Đổi mục tiêu</Link>
      </Button>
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

      <Suspense fallback={<Skeleton className="h-20 w-full" />}>
        <Welcome />
      </Suspense>

      <section aria-labelledby="stats" className="space-y-3">
        <h2 id="stats" className="text-xl font-semibold">
          Tổng quan học tập
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile icon={Clock3} label="Tổng thời gian học" value={null} tone="sky" />
          <StatTile icon={BookCheck} label="Bài đã hoàn thành" value={null} tone="sage" />
          <StatTile icon={Library} label="Từ vựng đã học" value={null} tone="lavender" />
          <StatTile icon={Flame} label="Chuỗi ngày học" value={null} tone="butter" />
        </div>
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
            Kiến thức cần ôn
          </h2>
          <EmptyState
            icon={TrendingDown}
            title="Chưa có dữ liệu"
            description="Khi làm bài tập và đề kiểm tra, hệ thống sẽ tìm ra chủ điểm còn yếu và gợi ý bài ôn (Phase 8)."
          />
        </section>
      </div>
    </div>
  );
}
