"use client";

import Link from "next/link";
import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { CopyForAi } from "@/components/ai/copy-for-ai";
import { FeedbackView } from "@/components/ai/feedback-view";
import { Button } from "@/components/ui/button";
import type { Feedback } from "@/lib/ai/feedback-schema";
import { getSpeakingFeedback, getWritingFeedback } from "@/lib/learning/ai-actions";
import { rememberBand } from "@/lib/learning/mock-score";

export interface StudioPrompt {
  slug: string;
  skill: "writing" | "speaking";
  target: { min: number; max: number };
  timeLimitMin?: number;
  /** What to paste into an outside AI before the answer (see markingBrief). */
  brief: string;
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}

/** Writing box or speaking recorder for one prompt, then the marking: by the site's AI when it is on, or by an AI chat of the learner's own. */
export function PromptStudio({ prompt, loginHref, aiEnabled }: { prompt: StudioPrompt; loginHref: string; aiEnabled: boolean }) {
  const key = `mm-draft-${prompt.slug}`;
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<{ fb: Feedback; text: string; id: string | null; saved: boolean; used: number; limit: number } | null>(null);
  const [error, setError] = useState<{ message: string; needLogin?: boolean } | null>(null);
  const [pending, start] = useTransition();
  const startedAt = useRef<number>(0);
  const [listening, setListening] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const rec = useRef<RecognitionLike | null>(null);
  const base = useRef("");

  useEffect(() => {
    const saved = localStorage.getItem(key);
    // Restoring a draft from the browser is the one thing the effect syncs.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setText(saved);
    const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
    setCanSpeak(prompt.skill === "speaking" && !!(w.SpeechRecognition ?? w.webkitSpeechRecognition));
    startedAt.current = Date.now();
  }, [key, prompt.skill]);

  const onChange = (v: string) => {
    setText(v);
    localStorage.setItem(key, v);
  };

  const toggleMic = () => {
    if (listening) {
      rec.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-GB";
    r.continuous = true;
    r.interimResults = true;
    base.current = text ? `${text.trim()} ` : "";
    r.onresult = (e) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      onChange(base.current + t.trim());
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  };

  const submit = () => {
    setError(null);
    rec.current?.stop();
    start(async () => {
      const args = { promptSlug: prompt.slug, text, timeSpentS: Math.round((Date.now() - startedAt.current) / 1000) };
      const res = prompt.skill === "writing" ? await getWritingFeedback(args) : await getSpeakingFeedback(args);
      if (res.ok) {
        setFeedback({ fb: res.feedback, text, id: res.id, saved: res.saved, used: res.used, limit: res.limit });
        localStorage.removeItem(key);
        rememberBand(prompt.slug, res.feedback.overall);
      } else setError({ message: res.message, needLogin: res.needLogin });
    });
  };

  const n = words(text);
  const writing = prompt.skill === "writing";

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
        <label htmlFor={`answer-${prompt.slug}`} className="text-lg font-semibold">
          {writing ? "Bài viết của bạn" : "Câu trả lời (văn bản nhận dạng giọng nói)"}
        </label>
        {!writing && (
          <div className="flex flex-wrap items-center gap-3">
            {canSpeak ? (
              <Button type="button" variant={listening ? "destructive" : "outline"} onClick={toggleMic}>
                {listening ? <Square aria-hidden /> : <Mic aria-hidden />} {listening ? "Dừng ghi" : "Bắt đầu nói"}
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">
                Trình duyệt này chưa hỗ trợ nhận dạng giọng nói. Bạn có thể gõ câu trả lời vào ô bên dưới.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              AI chỉ đọc văn bản. Phát âm chưa được đánh giá. Hãy sửa lại văn bản nếu máy nghe sai.
            </p>
          </div>
        )}
        <textarea
          id={`answer-${prompt.slug}`}
          lang="en"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          rows={writing ? 14 : 8}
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
      {aiEnabled && (
        <div className="space-y-2">
          <Button onClick={submit} disabled={pending || n === 0}>
            {pending ? "AI đang chấm, đợi chút nhé…" : "Gửi cho AI chấm"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Bài sẽ được gửi tới một dịch vụ AI bên ngoài để chấm. Đừng ghi họ tên, số điện thoại hay thông tin riêng tư.
          </p>
        </div>
      )}
      <CopyForAi slug={prompt.slug} brief={prompt.brief} answer={text} />
    </div>
  );
}
