import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarCheck, ChevronLeft, Clock3, Flame, LogIn, Target } from "lucide-react";

import { StatTile } from "@/components/dashboard/stat-tile";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getRoadmap } from "@/lib/content/roadmap";
import { getRoadmapProgress, getRoadmapResults } from "@/lib/learning/roadmap";
import { PROGRAMME_DAYS, weakAreas } from "@/lib/learning/roadmap-core";

export const metadata: Metadata = { title: "Báo cáo tiến bộ · Lộ trình 90 ngày" };

const signed = (n: number) => (n > 0 ? `+${n}` : n === 0 ? "0" : `−${-n}`);

async function Report() {
  const [progress, results] = await Promise.all([getRoadmapProgress(), getRoadmapResults()]);
  if (!progress || !results) {
    return <EmptyState icon={LogIn} title="Cần đăng nhập" description="Đăng nhập để xem báo cáo từ kết quả của bạn." />;
  }
  const { baseline, final, tests } = results;
  const { areas } = getRoadmap();
  const of = (r: typeof final, tag: string) => r?.areas.find((a) => a.tag === tag);
  const stillWeak = weakAreas((final ?? results.placement)?.areas ?? []);

  return (
    <div className="space-y-10">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile icon={CalendarCheck} label="Ngày đã hoàn thành" value={progress.completed} unit={`/ ${PROGRAMME_DAYS}`} tone="sage" />
        <StatTile
          icon={Clock3}
          label="Thời gian học"
          value={progress.seconds > 0 ? Math.round(progress.seconds / 60) : null}
          unit="phút"
          tone="sky"
        />
        <StatTile icon={Flame} label="Chuỗi ngày học" value={progress.streak} unit="ngày" tone="butter" />
      </div>

      <section aria-labelledby="compare" className="space-y-3">
        <h2 id="compare" className="text-xl font-semibold">
          Đầu vào và cuối khoá
        </h2>
        {!baseline && !final ? (
          <EmptyState
            icon={Target}
            title="Chưa có mốc so sánh"
            description="Làm bài kiểm tra đầu vào ngay bây giờ, rồi làm bài cuối khoá ở ngày 85 để thấy mình tiến bộ ở đâu."
            action={
              <Button asChild variant="outline">
                <Link href="/roadmap/placement">Làm bài đầu vào</Link>
              </Button>
            }
          />
        ) : (
          <Card className="gap-3 overflow-x-auto">
            <table className="w-full text-left">
              <caption className="pb-3 text-left text-sm text-muted-foreground">
                Số câu đúng ở từng mảng. Hai bài khác câu hỏi nhưng cùng mười mảng; mỗi mảng chỉ 2–3 câu nên chênh lệch một câu
                chưa nói lên nhiều.
              </caption>
              <thead>
                <tr className="border-b text-sm">
                  <th scope="col" className="py-2 pr-4">Mảng</th>
                  <th scope="col" className="px-3 py-2 text-right">Đầu vào</th>
                  <th scope="col" className="px-3 py-2 text-right">Cuối khoá</th>
                  <th scope="col" className="py-2 pl-3 text-right">Thay đổi</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {areas.map((a) => {
                  const b = of(baseline, a.tag);
                  const f = of(final, a.tag);
                  return (
                    <tr key={a.tag} className="border-b">
                      <th scope="row" className="py-2 pr-4 font-normal">{a.titleVi}</th>
                      <td className="px-3 py-2 text-right">{b ? `${b.correct}/${b.total}` : "–"}</td>
                      <td className="px-3 py-2 text-right">{f ? `${f.correct}/${f.total}` : "–"}</td>
                      <td className="py-2 pl-3 text-right">
                        {b && f && b.total && f.total
                          ? `${signed(Math.round((100 * f.correct) / f.total - (100 * b.correct) / b.total))} điểm %`
                          : "–"}
                      </td>
                    </tr>
                  );
                })}
                <tr className="font-semibold">
                  <th scope="row" className="py-2 pr-4">Tổng</th>
                  <td className="px-3 py-2 text-right">{baseline ? `${baseline.score}/${baseline.max}` : "–"}</td>
                  <td className="px-3 py-2 text-right">{final ? `${final.score}/${final.max}` : "–"}</td>
                  <td className="py-2 pl-3 text-right">
                    {baseline && final
                      ? `${signed(Math.round((100 * final.score) / final.max - (100 * baseline.score) / baseline.max))} điểm %`
                      : "–"}
                  </td>
                </tr>
              </tbody>
            </table>
            {!final && (
              <p className="text-sm">
                Bài cuối khoá nằm ở{" "}
                <Link href="/roadmap/85" className="font-medium underline underline-offset-4">
                  ngày 85
                </Link>
                .
              </p>
            )}
          </Card>
        )}
        {stillWeak.length > 0 && (
          <p>
            <span className="font-semibold">Nên luyện thêm: </span>
            {stillWeak.map((a) => a.title).join(", ")}.
          </p>
        )}
      </section>

      <section aria-labelledby="weekly" className="space-y-3">
        <h2 id="weekly" className="text-xl font-semibold">
          Bài kiểm tra trong khoá
        </h2>
        {tests.length === 0 ? (
          <p className="text-muted-foreground">Chưa có bài nào. Bài kiểm tra đầu tiên ở ngày 7.</p>
        ) : (
          <Card className="gap-0 p-0">
            <ul className="divide-y">
              {tests.map((t) => (
                <li key={t.day} className="flex items-center justify-between gap-3 px-4 py-3">
                  <Link href={`/roadmap/${t.day}`} className="hover:underline">
                    <span className="font-medium">{t.titleVi}</span>
                    <span className="block text-sm text-muted-foreground">Ngày {t.day}, lấy lần làm tốt nhất</span>
                  </Link>
                  <span className="font-semibold tabular-nums">
                    {t.score}/{t.max}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>
    </div>
  );
}

export default function ReportPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href="/roadmap">
          <ChevronLeft aria-hidden /> Lộ trình 90 ngày
        </Link>
      </Button>
      <PageHeader
        eyebrow="IELTS 90-Day Programme"
        title="Báo cáo tiến bộ"
        description="Mọi con số lấy từ bài bạn đã nộp và thời gian bạn đã học. Báo cáo không quy đổi ra band IELTS."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Report />
      </Suspense>
    </div>
  );
}
