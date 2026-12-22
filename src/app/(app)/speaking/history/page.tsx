import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Mic } from "lucide-react";

import { TimeChart } from "@/components/charts/charts";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/speaking/back-link";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { lessonLink } from "@/lib/content/lesson-link";
import { findPrompt } from "@/lib/content/prompts";
import { studioSessions } from "@/lib/learning/progress-report";
import { getSpeakingHistory, type SpeakingRecord } from "@/lib/learning/speaking";
import { topicWords } from "@/lib/speaking/content";
import { basicWords, ERROR_LABEL, LESSONS_FOR_ERROR, pastSuggestions, recurringErrors } from "@/lib/speaking/core";
import { spread } from "@/lib/learning/roadmap-core";

export const metadata: Metadata = { title: "Lịch sử nói" };

const MODE = { practice: "Luyện tập", mock: "Thi thử", examiner: "Giám khảo AI" } as const;
const when = (at: string) => new Date(at).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const box = "space-y-3 rounded-xl border bg-card p-5";

async function History() {
  const history = await getSpeakingHistory();
  if (!history) return <EmptyState icon={Mic} title="Cần đăng nhập" description="Đăng nhập để xem các bài nói đã lưu." />;
  if (!history.length) {
    return (
      <EmptyState
        icon={Mic}
        title="Chưa có bài nói nào"
        description="Bài nói bạn gửi phân tích hoặc lưu lại sẽ nằm ở đây, kèm bản ghi âm và nhận xét."
        action={
          <Button asChild>
            <Link href="/speaking">Chọn câu hỏi để nói</Link>
          </Button>
        }
      />
    );
  }
  const scored = history.filter((h) => h.overall !== null).slice(0, 20).reverse();
  return (
    <div className="space-y-6">
      {scored.length >= 2 && (
        <section className={box} aria-label="Band theo thời gian">
          <TimeChart
            title="Band ước lượng qua các bài"
            unit="band"
            kind="line"
            max={9}
            points={scored.map((h) => ({ label: when(h.at).split(" ").at(-1)!.slice(0, 5), name: `${h.title}, ${when(h.at)}`, value: h.overall }))}
          />
        </section>
      )}
      <Patterns history={history} />
      <section aria-labelledby="all" className="space-y-3">
        <h2 id="all" className="text-xl font-semibold">
          Các bài nói
        </h2>
        <ul className="divide-y rounded-xl border bg-card">
          {history.map((h) => (
            <li key={h.id}>
              <Link href={`/speaking/history/${h.id}`} className="flex items-center gap-4 p-4 outline-none hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{h.title}</span>
                  <span className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                    <Badge variant="muted">{MODE[h.mode]}</Badge> {when(h.at)}
                  </span>
                </span>
                <span className="shrink-0 text-right font-semibold tabular-nums">{h.overall === null ? "Chưa chấm" : h.overall.toFixed(1)}</span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** What keeps coming back across sessions, and what to study for it. */
function Patterns({ history }: { history: SpeakingRecord[] }) {
  const sessions = studioSessions(history);
  const errors = recurringErrors(sessions).slice(0, 4);
  const basic = basicWords(sessions);
  const topics = [...new Set(history.slice(0, 10).flatMap((h) => (h.promptSlug && findPrompt(h.promptSlug)?.vocabTopics) || []))];
  const phrases = basic.length ? spread(topicWords(topics).filter((w) => w.type === "collocation"), 6) : [];
  const suggested = pastSuggestions(sessions);
  if (!errors.length && !basic.length) return null;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {errors.length > 0 && (
        <section className={box}>
          <h2 className="text-xl font-semibold">Lỗi lặp lại</h2>
          <ul className="space-y-4">
            {errors.map((e) => (
              <li key={e.tag} className="space-y-1">
                <p className="font-medium">
                  {ERROR_LABEL[e.tag]} <span className="font-normal text-muted-foreground">· {e.sessions} bài nói</span>
                </p>
                {e.example && (
                  <p className="text-sm">
                    <span lang="en">“{e.example.quote}”</span> → <span lang="en">{e.example.corrected}</span>
                  </p>
                )}
                {(LESSONS_FOR_ERROR[e.tag] ?? []).flatMap((s) => lessonLink(s) ?? []).map((l) => (
                  <Link key={l.href} href={l.href} className="mr-4 inline-block text-sm font-medium underline underline-offset-4">
                    Học: {l.title}
                  </Link>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
      {basic.length > 0 && (
        <section className={box}>
          <h2 className="text-xl font-semibold">Từ bạn dùng quá nhiều</h2>
          <p>
            {basic.map((b, i) => (
              <span key={b.word}>
                {i > 0 && ", "}
                <span lang="en" className="font-medium">
                  {b.word}
                </span>{" "}
                ({b.count} lần)
              </span>
            ))}
          </p>
          {suggested.length > 0 && (
            <div>
              <h3 className="font-medium">AI từng gợi ý cho bạn</h3>
              <ul>
                {suggested.map((v) => (
                  <li key={v.suggestion}>
                    <span lang="en" className="font-medium">{v.suggestion}</span>
                    <span className="text-muted-foreground">: {v.meaningVi}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {phrases.length > 0 && (
            <div>
              <h3 className="font-medium">Collocation theo chủ đề bạn đã nói</h3>
              <ul>
                {phrases.map((p) => (
                  <li key={p.headword}>
                    <span lang="en" className="font-medium">{p.headword}</span>
                    <span className="text-muted-foreground">: {p.meaningVi}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <BackLink />
      <PageHeader eyebrow="Speaking Studio" title="Lịch sử nói" description="Bản ghi và nhận xét chỉ mình bạn xem được. Band là ước lượng của AI." />
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <History />
      </Suspense>
    </div>
  );
}
