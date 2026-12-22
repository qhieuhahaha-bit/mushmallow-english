import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookCheck, ChartLine, Clock3, Languages, ListChecks, Mic, Repeat2, Target, Waypoints } from "lucide-react";

import { Heatmap, TimeChart, type Point } from "@/components/charts/charts";
import { StatTile } from "@/components/dashboard/stat-tile";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { exerciseHref } from "@/lib/content/exercise-href";
import { lessonLink } from "@/lib/content/lesson-link";
import { getAnalytics } from "@/lib/learning/mistakes";
import { addDays, between, byWeek, mondayOf, totals, type Totals } from "@/lib/learning/progress-core";
import { getProgressReport, WEEKS, type ProgressReport } from "@/lib/learning/progress-report";
import { tagLabel } from "@/lib/learning/tag-labels";
import { ERROR_LABEL, LESSONS_FOR_ERROR } from "@/lib/speaking/core";

export const metadata: Metadata = { title: "Tiến độ học tập" };

const vi = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const dm = (day: string) => `${day.slice(8)}/${day.slice(5, 7)}`;
const box = "rounded-xl border bg-card p-5";

/** "+5 so với tuần trước", or nothing when one side is missing. */
function delta(now: number | null, before: number | null, unit: string, than: string) {
  if (now === null || before === null) return undefined;
  const d = Math.round(10 * (now - before)) / 10;
  return d === 0 ? `Bằng ${than}` : `${d > 0 ? "+" : "−"}${vi(Math.abs(d))} ${unit} so với ${than}`;
}

async function Report() {
  const r = await getProgressReport();
  if (!r) {
    return (
      <EmptyState
        icon={ChartLine}
        title="Cần đăng nhập"
        description="Tiến độ được tính từ bài học, bài tập và bài nói của riêng bạn."
        action={
          <Button asChild>
            <Link href="/login?next=/progress">Đăng nhập</Link>
          </Button>
        }
      />
    );
  }
  if (!r.rows.length) {
    return (
      <EmptyState
        icon={ChartLine}
        title="Chưa có hoạt động nào"
        description="Học một ngày trong lộ trình, làm bài tập hoặc ôn từ vựng, số liệu thật của bạn sẽ hiện ở đây."
        action={
          <Button asChild>
            <Link href="/roadmap">Mở lộ trình 90 ngày</Link>
          </Button>
        }
      />
    );
  }
  const start = addDays(mondayOf(r.today), -7 * (WEEKS - 1));
  const minutes = new Map(r.rows.map((d) => [d.day, Math.round(d.seconds / 60)]));
  const calendar = [];
  for (let day = start; day <= r.today; day = addDays(day, 1)) calendar.push({ day, minutes: minutes.get(day) ?? 0 });

  return (
    <div className="space-y-6">
      <section className={box} aria-label="Lịch học">
        <Heatmap days={calendar} goal={r.goalMinutes} />
      </section>
      <Tabs defaultValue="day" className="space-y-5">
        <TabsList aria-label="Khoảng thời gian">
          <TabsTrigger value="day">Hôm nay</TabsTrigger>
          <TabsTrigger value="week">Tuần này</TabsTrigger>
          <TabsTrigger value="month">30 ngày</TabsTrigger>
        </TabsList>
        <TabsContent value="day">
          <Daily r={r} />
        </TabsContent>
        <TabsContent value="week">
          <Weekly r={r} />
        </TabsContent>
        <TabsContent value="month">
          <Monthly r={r} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

const Tiles = ({ children }: { children: React.ReactNode }) => <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;

function Daily({ r }: { r: ProgressReport }) {
  const t = totals(between(r.rows, r.today, r.today));
  const points: Point[] = Array.from({ length: 14 }, (_, i) => {
    const day = addDays(r.today, i - 13);
    return { label: dm(day), name: dm(day), value: totals(between(r.rows, day, day)).minutes };
  });
  return (
    <div className="space-y-5">
      <Tiles>
        <StatTile icon={Clock3} label="Thời gian học" value={t.minutes} unit={`/ ${r.goalMinutes} phút`} tone="sky" />
        <StatTile icon={BookCheck} label="Bài học xong" value={t.lessons} unit="bài" tone="sage" />
        <StatTile icon={Languages} label="Từ mới" value={t.newWords} unit="từ" tone="butter" />
        <StatTile icon={Waypoints} label="Collocation mới" value={t.newCollocations} unit="cụm" tone="lavender" />
        <StatTile
          icon={ListChecks}
          label="Điểm bài tập trung bình"
          value={t.score === null ? null : vi(t.score)}
          unit="/ 10"
          hint={t.attempts ? `${t.attempts} lần nộp` : undefined}
          tone="blush"
        />
        <StatTile icon={Mic} label="Bài nói" value={t.speaking} unit="bài" tone="sky" />
      </Tiles>
      <div className={box}>
        <TimeChart title="Thời gian học 14 ngày" unit="phút" points={points} kind="bars" />
      </div>
    </div>
  );
}

function Weekly({ r }: { r: ProgressReport }) {
  const weeks = byWeek(r.rows, r.today, 12);
  const now = weeks[11].totals;
  const before = weeks[10].totals;
  const line = (key: "grammar" | "retention" | "band"): Point[] =>
    weeks.map((w) => ({ label: dm(w.from), name: `Tuần từ ${dm(w.from)}`, value: w.totals[key] }));
  const than = "tuần trước";
  return (
    <div className="space-y-5">
      <Tiles>
        <StatTile icon={Clock3} label="Tổng thời gian" value={now.minutes} unit="phút" hint={delta(now.minutes, before.minutes, "phút", than)} tone="sky" />
        <StatTile
          icon={Target}
          label="Hoàn thành mục tiêu tuần"
          value={Math.min(100, Math.round((100 * now.minutes) / Math.max(1, 7 * r.goalMinutes)))}
          unit="%"
          hint={`Mục tiêu ${7 * r.goalMinutes} phút, đã học ${now.activeDays}/7 ngày`}
          tone="butter"
        />
        <StatTile icon={ListChecks} label="Điểm bài tập trung bình" value={now.score === null ? null : vi(now.score)} unit="/ 10" hint={delta(now.score, before.score, "điểm", than)} tone="blush" />
        <StatTile icon={BookCheck} label="Đúng ngữ pháp" value={now.grammar} unit="%" hint={delta(now.grammar, before.grammar, "điểm %", than)} tone="lavender" />
        <StatTile icon={Repeat2} label="Nhớ từ vựng khi ôn" value={now.retention} unit="%" hint={delta(now.retention, before.retention, "điểm %", than)} tone="sage" />
        <StatTile icon={Mic} label="Band nói (AI ước lượng)" value={now.band === null ? null : vi(now.band)} hint={`${now.speaking} bài nói tuần này`} tone="sky" />
      </Tiles>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className={box}>
          <TimeChart
            title="Thời gian học theo tuần"
            unit="phút"
            kind="bars"
            points={weeks.map((w) => ({ label: dm(w.from), name: `Tuần từ ${dm(w.from)}`, value: w.totals.minutes }))}
          />
        </div>
        <Line title="Tỉ lệ đúng ngữ pháp" unit="%" points={line("grammar")} max={100} />
        <Line title="Tỉ lệ nhớ từ khi ôn" unit="%" points={line("retention")} max={100} />
        <Line title="Band nói, AI ước lượng" unit="band" points={line("band")} max={9} />
      </div>
    </div>
  );
}

function Line({ title, unit, points, max }: { title: string; unit: string; points: Point[]; max: number }) {
  return (
    <div className={box}>
      {points.some((p) => p.value !== null) ? (
        <TimeChart title={title} unit={unit} points={points} kind="line" max={max} />
      ) : (
        <>
          <p className="font-medium">{title}</p>
          <p className="mt-1 text-muted-foreground">Chưa có dữ liệu trong 12 tuần gần nhất.</p>
        </>
      )}
    </div>
  );
}

async function Monthly({ r }: { r: ProgressReport }) {
  const a = await getAnalytics();
  const now: Totals = totals(between(r.rows, addDays(r.today, -29), r.today));
  const before = totals(between(r.rows, addDays(r.today, -59), addDays(r.today, -30)));
  const than = "30 ngày trước đó";
  const { cards } = r;
  const lessons = r.speakingErrors.slice(0, 3).flatMap((e) => (LESSONS_FOR_ERROR[e.tag] ?? []).slice(0, 1).flatMap((s) => lessonLink(s) ?? []));
  return (
    <div className="space-y-5">
      <Tiles>
        <StatTile icon={BookCheck} label="Đúng ngữ pháp" value={now.grammar} unit="%" hint={delta(now.grammar, before.grammar, "điểm %", than)} tone="lavender" />
        <StatTile icon={Languages} label="Từ mới đã học" value={now.newWords} unit="từ" hint={`Nhớ chắc ${cards.wordsMastered}/${cards.words} từ trong lịch ôn`} tone="butter" />
        <StatTile
          icon={Waypoints}
          label="Collocation nhớ chắc"
          value={cards.collocations ? cards.collocationsMastered : null}
          unit={`/ ${cards.collocations} cụm`}
          hint={`${now.newCollocations} cụm mới trong 30 ngày`}
          tone="sage"
        />
        <StatTile icon={Mic} label="Band nói (AI ước lượng)" value={now.band === null ? null : vi(now.band)} hint={delta(now.band, before.band, "band", than) ?? `${now.speaking} bài nói`} tone="sky" />
        <StatTile icon={ListChecks} label="Điểm bài tập trung bình" value={now.score === null ? null : vi(now.score)} unit="/ 10" hint={`${now.attempts} lần nộp`} tone="blush" />
        <StatTile icon={Clock3} label="Tổng thời gian" value={now.minutes} unit="phút" hint={`${now.activeDays}/30 ngày có học`} tone="sky" />
      </Tiles>

      <section className={`${box} space-y-3`}>
        <h2 className="text-xl font-semibold">Mức nắm ngữ pháp theo chủ điểm</h2>
        {r.tags.length ? (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Bảng ngữ pháp theo chủ điểm">
            <table className="w-full text-left">
              <thead>
                <tr className="text-sm text-muted-foreground">
                  <th scope="col" className="py-2 pr-4 font-medium">Chủ điểm</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Đúng</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Số câu</th>
                  <th scope="col" className="py-2 text-right font-medium">Thay đổi</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {r.tags.slice(0, 12).map((t) => (
                  <tr key={t.tag} className="border-t">
                    <th scope="row" className="py-2 pr-4 font-normal">{tagLabel(t.tag)}</th>
                    <td className="py-2 pr-4 text-right font-semibold">{t.accuracy}%</td>
                    <td className="py-2 pr-4 text-right">{t.answered}</td>
                    <td className="py-2 text-right">{t.change === null ? "–" : `${t.change > 0 ? "+" : t.change < 0 ? "−" : ""}${Math.abs(t.change)}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted-foreground">Cần ít nhất 5 câu cho một chủ điểm trong 30 ngày qua.</p>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${box} space-y-3`}>
          <h2 className="text-xl font-semibold">Lỗi lặp lại khi nói</h2>
          {r.speakingErrors.length ? (
            <ul className="space-y-1.5">
              {r.speakingErrors.slice(0, 5).map((e) => (
                <li key={e.tag} className="flex justify-between gap-4">
                  <span>{ERROR_LABEL[e.tag]}</span>
                  <span className="text-muted-foreground tabular-nums">{e.sessions} bài nói</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Chưa thấy lỗi nào xuất hiện ở từ hai bài nói trở lên.</p>
          )}
        </section>
        <section className={`${box} space-y-3`}>
          <h2 className="text-xl font-semibold">Nên học tiếp</h2>
          {lessons.length || a?.recommendations.length ? (
            <ul className="space-y-2">
              {lessons.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="font-medium underline underline-offset-4">{l.title}</Link>
                  <span className="block text-sm text-muted-foreground">Vì lỗi này lặp lại khi bạn nói</span>
                </li>
              ))}
              {a?.recommendations.map((x) => (
                <li key={x.slug}>
                  <Link href={exerciseHref(x.slug) ?? "/roadmap"} className="font-medium underline underline-offset-4">{x.title}</Link>
                  <span className="block text-sm text-muted-foreground">
                    {tagLabel(x.tag)}: mới đúng {x.accuracy}%
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Chưa đủ dữ liệu để gợi ý. Làm thêm vài bài tập nhé.</p>
          )}
        </section>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Cá nhân"
        title="Tiến độ học tập"
        description="Tính từ hoạt động đã lưu của bạn, theo giờ Việt Nam. Ô chưa có dữ liệu được để trống, không ước đoán."
      />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Report />
      </Suspense>
    </div>
  );
}
