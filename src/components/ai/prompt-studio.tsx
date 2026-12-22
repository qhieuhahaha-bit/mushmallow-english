"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import { FeedbackView } from "@/components/ai/feedback-view";
import { Button } from "@/components/ui/button";
import type { Feedback } from "@/lib/ai/feedback-schema";
import { getWritingFeedback } from "@/lib/learning/ai-actions";

export interface StudioPrompt {
  slug: string;
  text: string;
  visual?: { caption: string; headers: string[]; rows: string[][] };
  target: { min: number; max: number };
  timeLimitMin?: number;
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Writing box for one prompt, then the AI's marking. */
export function PromptStudio({
  prompt,
  loginHref,
}: {
  prompt: StudioPrompt;
  loginHref: string;
}) {
  const key = `mm-draft-${prompt.slug}`;
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<{ fb: Feedback; text: string; id: string | null; saved: boolean; used: number; limit: number } | null>(null);
  const [error, setError] = useState<{ message: string; needLogin?: boolean } | null>(null);
  const [pending, start] = useTransition();
  const startedAt = useRef<number>(0);

  useEffect(() => {
    const saved = localStorage.getItem(key);
    // Restoring a draft from the browser is the one thing the effect syncs.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setText(saved);
    startedAt.current = Date.now();
  }, [key]);

  const onChange = (v: string) => {
    setText(v);
    localStorage.setItem(key, v);
  };

  const submit = () => {
    setError(null);
    start(async () => {
      const args = { promptSlug: prompt.slug, text, timeSpentS: Math.round((Date.now() - startedAt.current) / 1000) };
      const res = await getWritingFeedback(args);
      if (res.ok) {
        setFeedback({ fb: res.feedback, text, id: res.id, saved: res.saved, used: res.used, limit: res.limit });
        localStorage.removeItem(key);
      } else setError({ message: res.message, needLogin: res.needLogin });
    });
  };

  const n = words(text);

  if (feedback) {
    return (
      <div className="space-y-6">
        <FeedbackView feedback={feedback.fb} text={feedback.text} />
        <p className="text-sm text-muted-foreground">
          Lượt dùng AI hôm nay: {feedback.used}/{feedback.limit}.{" "}
          {feedback.saved ? "Bài và nhận xét đã được lưu." : "Chưa lưu được bài vào tài khoản."}
        </p>
        <Button
          variant="outline"
          onClick={() => {
            setText(feedback.text);
            localStorage.setItem(key, feedback.text);
            setFeedback(null);
          }}
        >
          Sửa lại bài và chấm lần nữa
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="answer" className="text-lg font-semibold">
          Bài viết của bạn
        </label>
        <textarea
          id="answer"
          lang="en"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          rows={14}
          maxLength={8000}
          className="w-full rounded-xl border bg-card p-4 leading-7 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          spellCheck={false}
        />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {n} từ · gợi ý {prompt.target.min}–{prompt.target.max} từ
          {prompt.timeLimitMin ? ` · ${prompt.timeLimitMin} phút` : ""}
        </p>
      </div>
      {error && (
        <div role="alert" className="rounded-xl border border-blush-ink/30 bg-blush-soft p-4 text-blush-ink">
          <p>{error.message}</p>
          {error.needLogin && (
            <Button asChild className="mt-3">
              <Link href={loginHref}>Đăng nhập</Link>
            </Button>
          )}
        </div>
      )}
      <Button onClick={submit} disabled={pending || n === 0}>
        {pending ? "AI đang chấm, đợi chút nhé…" : "Gửi cho AI chấm"}
      </Button>
    </div>
  );
}
