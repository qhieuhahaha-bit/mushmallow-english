import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookCheck, Clock3, Flame, Library, Target, TrendingDown } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { StatTile } from "@/components/dashboard/stat-tile";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Bảng điều khiển" };

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Bảng điều khiển"
        title="Chào mừng đến với Mushmallow English"
        description="Theo dõi tiến độ, mục tiêu mỗi ngày và bài học tiếp theo ở đây."
      />

      <Callout tone="info" title="Bạn đang dùng thử bản Phase 1">
        Chưa có tài khoản và dữ liệu học tập, nên các ô thống kê bên dưới đang trống (không hiển thị số liệu giả). Đăng
        nhập và lưu tiến độ sẽ có từ Phase 2; thống kê chi tiết có ở Phase 8.
      </Callout>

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
          <EmptyState
            icon={Target}
            title="Chưa đặt mục tiêu"
            description="Sau khi đăng nhập (Phase 2), anh/chị đặt số phút học mỗi ngày và theo dõi tiến độ tại đây."
          />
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
