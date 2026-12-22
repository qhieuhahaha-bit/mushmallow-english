import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Mic } from "lucide-react";
import { z } from "zod";

import { FeedbackView } from "@/components/ai/feedback-view";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/speaking/back-link";
import { RecordActions } from "@/components/speaking/record-actions";
import { PronunciationView, SpeakingFeedbackView } from "@/components/speaking/speaking-feedback";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { findPrompt } from "@/lib/content/prompts";
import { getSpeakingDetail } from "@/lib/learning/speaking";

export const metadata: Metadata = { title: "Bài nói đã lưu" };

/** The menus read the address, which is unknown until the request; there is nothing to prerender for a private page. */
export const instant = false;

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = z.uuid().safeParse(id).success ? await getSpeakingDetail(id) : null;
  if (!d) return <EmptyState icon={Mic} title="Không tìm thấy bài nói" description="Bài có thể đã bị xoá, hoặc thuộc về tài khoản khác." />;
  const prompt = d.promptSlug ? findPrompt(d.promptSlug) : null;
  const text = d.text.trim();
  const studio = d.feedback && "kind" in d.feedback && d.feedback.kind === "speaking_studio" ? d.feedback : null;
  const typed = d.heard !== null && d.heard.trim() !== text;
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={new Date(d.at).toLocaleString("vi-VN", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" })}
        title={d.title}
      />
      {prompt && (
        <p>
          <span lang="en" className="text-lg">{prompt.text}</span>{" "}
          <Link href={`/ielts/${prompt.level}/speaking/${prompt.slug}`} className="font-medium underline underline-offset-4">
            Nói lại câu này
          </Link>
        </p>
      )}
      {d.audioUrl && <audio controls preload="none" src={d.audioUrl} className="w-full max-w-lg" aria-label="Nghe lại bài nói" />}
      {d.turns.length > 0 && (
        <section aria-labelledby="turns" className="space-y-3">
          <h2 id="turns" className="text-xl font-semibold">Từng câu hỏi</h2>
          <ol className="space-y-3">
            {d.turns.map((t, i) => (
              <li key={i} className="space-y-2 rounded-xl border bg-card p-4">
                <p className="font-medium">
                  <span className="text-muted-foreground">Part {t.part} · </span>
                  <span lang="en">{t.question}</span>
                </p>
                {t.audioUrl && <audio controls preload="none" src={t.audioUrl} className="w-full max-w-lg" aria-label={`Nghe lại câu ${i + 1}`} />}
                <p lang="en" className="leading-7">{t.answer}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
      {studio ? (
        <SpeakingFeedbackView
          feedback={studio}
          text={text}
          corrected={d.corrected}
          metrics={d.metrics}
          pronunciation={d.pronunciation}
          modelAnswers={d.modelAnswers}
          id={d.id}
        />
      ) : d.feedback ? (
        <FeedbackView feedback={d.feedback as React.ComponentProps<typeof FeedbackView>["feedback"]} text={d.text} />
      ) : (
        <section className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="text-xl font-semibold">Văn bản bài nói</h2>
          <p lang="en" className="leading-8 whitespace-pre-wrap">{text}</p>
          {d.pronunciation && <PronunciationView result={d.pronunciation} />}
        </section>
      )}
      {typed && (
        <details className="rounded-xl border bg-card p-5">
          <summary className="cursor-pointer font-medium">Bản máy nghe được trước khi bạn sửa</summary>
          <p lang="en" className="mt-3 leading-8 whitespace-pre-wrap">{d.heard}</p>
        </details>
      )}
      <RecordActions id={d.id} marked={d.feedback !== null} />
    </div>
  );
}

export default function Page({ params }: PageProps<"/speaking/history/[id]">) {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <BackLink href="/speaking/history">Lịch sử nói</BackLink>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Detail params={params} />
      </Suspense>
      <Button asChild variant="outline">
        <Link href="/speaking">Chọn câu hỏi khác</Link>
      </Button>
    </div>
  );
}
