"use client";

import { Fragment } from "react";

import { Badge } from "@/components/ui/badge";
import type { Feedback, Issue } from "@/lib/ai/feedback-schema";

const BAND_LABEL: Record<string, string> = {
  taskResponse: "Task Response",
  coherence: "Coherence & Cohesion",
  lexical: "Lexical Resource",
  grammar: "Grammatical Range & Accuracy",
  fluency: "Fluency & Coherence",
};
const CATEGORY_LABEL: Record<string, string> = {
  grammar: "Ngữ pháp",
  vocabulary: "Từ vựng",
  spelling: "Chính tả",
  punctuation: "Dấu câu",
  coherence: "Liên kết",
  task: "Đúng đề",
};

/** The learner's text with each located issue underlined; the number links to the list below. */
function Marked({ text, issues }: { text: string; issues: Issue[] }) {
  const sorted = [...issues].sort((a, b) => a.start - b.start);
  const parts: React.ReactNode[] = [];
  let at = 0;
  sorted.forEach((it, i) => {
    if (it.start < at) return;
    parts.push(<Fragment key={`t${i}`}>{text.slice(at, it.start)}</Fragment>);
    parts.push(
      <a
        key={`i${i}`}
        href={`#issue-${issues.indexOf(it) + 1}`}
        className={
          it.severity === "error"
            ? "rounded bg-blush-soft px-0.5 text-blush-ink underline decoration-wavy underline-offset-4"
            : "rounded bg-butter-soft px-0.5 text-butter-ink underline underline-offset-4"
        }
      >
        {text.slice(it.start, it.end)}
        <sup className="ml-0.5 text-[10px] font-semibold">{issues.indexOf(it) + 1}</sup>
      </a>,
    );
    at = it.end;
  });
  parts.push(<Fragment key="end">{text.slice(at)}</Fragment>);
  return (
    <p lang="en" className="leading-8 whitespace-pre-wrap">
      {parts}
    </p>
  );
}

/** Bands, comments and corrections returned by the AI. */
export function FeedbackView({ feedback, text }: { feedback: Feedback; text: string }) {
  const rewrite = feedback.kind === "writing" ? feedback.rewrite : feedback.improvedAnswer;
  return (
    <div className="space-y-6" data-testid="ai-feedback">
      <section aria-labelledby="fb-bands" className="space-y-3 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="fb-bands" className="text-xl font-semibold">
            Band ước lượng
          </h2>
          <p className="text-3xl font-bold" aria-label={`Band tổng ${feedback.overall}`}>
            {feedback.overall.toFixed(1)}
          </p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {Object.entries(feedback.bands).map(([k, v]) => (
            <li key={k} className="flex items-center justify-between rounded-lg bg-sky-soft px-3 py-2 text-sky-ink">
              <span className="text-sm">{BAND_LABEL[k] ?? k}</span>
              <span className="font-semibold">{(v as number).toFixed(1)}</span>
            </li>
          ))}
          {feedback.kind === "speaking" && (
            <li className="flex items-center justify-between rounded-lg bg-muted px-3 py-2 text-muted-foreground">
              <span className="text-sm">Pronunciation</span>
              <span className="text-sm">Chưa đánh giá</span>
            </li>
          )}
        </ul>
        <p className="text-xs text-muted-foreground">
          Đây là ước lượng của AI để bạn tự luyện, không phải điểm thi chính thức. Nội dung do AI tạo, có thể sai.
        </p>
      </section>

      <section className="space-y-2 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Nhận xét chung</h2>
        <p>{feedback.summaryVi}</p>
        {feedback.strengthsVi.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {feedback.strengthsVi.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="fb-text" className="space-y-3 rounded-xl border bg-card p-5">
        <h2 id="fb-text" className="text-lg font-semibold">
          Bài của bạn, đánh dấu lỗi
        </h2>
        <Marked text={text} issues={feedback.issues} />
        {feedback.issues.length === 0 ? (
          <p className="text-sm text-muted-foreground">AI không đánh dấu lỗi cụ thể nào.</p>
        ) : (
          <ol className="space-y-3 pt-2">
            {feedback.issues.map((it, i) => (
              <li key={i} id={`issue-${i + 1}`} className="scroll-mt-24 rounded-lg border p-3 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{i + 1}.</span>
                  <Badge variant={it.severity === "error" ? "blush" : "butter"}>{CATEGORY_LABEL[it.category]}</Badge>
                  <span lang="en" className="line-through opacity-70">
                    {it.quote}
                  </span>
                  <span aria-hidden>→</span>
                  <span lang="en" className="font-medium">
                    {it.fix || "(bỏ)"}
                  </span>
                </p>
                <p className="mt-1">{it.explanationVi}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {feedback.upgrades.length > 0 && (
        <section className="space-y-2 rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Nâng cấp cách diễn đạt</h2>
          <ul className="space-y-2 text-sm">
            {feedback.upgrades.map((u) => (
              <li key={u.original}>
                <span lang="en">{u.original}</span> <span aria-hidden>→</span>{" "}
                <span lang="en" className="font-medium">
                  {u.better}
                </span>
                {u.noteVi && <span className="block text-muted-foreground">{u.noteVi}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {feedback.kind === "writing" && (
        <section className="space-y-2 rounded-xl border bg-card p-5">
          <h2 className="text-lg font-semibold">Bố cục và lập luận</h2>
          <p>{feedback.structureVi}</p>
        </section>
      )}

      <section className="space-y-2 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">
          {feedback.kind === "writing" ? "Bản viết lại đã sửa lỗi" : "Câu trả lời gợi ý"}
        </h2>
        <p lang="en" className="leading-8 whitespace-pre-wrap">
          {rewrite}
        </p>
      </section>
    </div>
  );
}
