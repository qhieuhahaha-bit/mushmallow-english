"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Lightbulb, Loader2, Timer } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { Button } from "@/components/ui/button";
import { SpeakButton } from "@/components/vocab/speak-button";
import { countWords } from "@/lib/speaking/core";
import type { StudioPrompt } from "@/lib/speaking/prompt";

import { RecorderPanel } from "./recorder-panel";
import { SpeakingFeedbackView } from "./speaking-feedback";
import { clockText, metricsFor, useAnswerCapture } from "./use-answer-capture";
import { useCapabilities, useCaptureMethods, type CaptureMethod } from "./use-capabilities";
import { useCountdown } from "./use-countdown";
import { PHASE_LABEL, useSubmission } from "./use-submission";

const METHOD_NOTE: Record<CaptureMethod, string> = {
  server: "Bản ghi được gửi tới dịch vụ nhận dạng giọng nói để chuyển thành văn bản, giữ nguyên lời bạn nói.",
  live: "Trình duyệt vừa ghi âm vừa chuyển lời nói thành văn bản. Một số trình duyệt gửi âm thanh tới dịch vụ nhận dạng của hãng.",
  dictate: "Điện thoại không ghi âm được khi đang nhận dạng giọng nói, nên cách này chỉ lấy văn bản.",
  record: "Chỉ ghi âm. Bạn nghe lại rồi gõ những gì đã nói vào ô văn bản.",
  none: "",
};

/** Practice mode: no time limit, as many recordings as you like, hints, and feedback on each answer. */
export function SpeakingStudio({
  prompt,
  loginHref,
  logTime = true,
  onDone,
}: {
  prompt: StudioPrompt;
  loginHref: string;
  /** Off where another timer already counts the time. */
  logTime?: boolean;
  /** Called once the answer has been saved. */
  onDone?: () => void;
}) {
  const uid = useId();
  const caps = useCapabilities();
  const methods = useCaptureMethods(caps);
  const [picked, setPicked] = useState<CaptureMethod | null>(null);
  const method = picked && methods.includes(picked) ? picked : methods[0];
  const capture = useAnswerCapture(method);
  const send = useSubmission(caps);
  const [text, setText] = useState("");
  const [seen, setSeen] = useState(capture.capture);
  const [hints, setHints] = useState(false);
  const [keepAudio, setKeepAudio] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const left = useCountdown(60, preparing, () => {
    setPreparing(false);
    void capture.start();
  });

  // A new recording replaces the text with what was heard (adjusted while rendering, as React advises).
  if (capture.capture !== seen) {
    setSeen(capture.capture);
    if (capture.capture?.heard) setText(capture.capture.heard);
  }

  const words = countWords(text);
  const recording = capture.state === "recording" || capture.state === "paused" || capture.state === "starting";

  const submit = async () => {
    const c = capture.capture;
    const ok = await send.submit({
      data: {
        mode: "practice",
        promptSlug: prompt.slug,
        title: prompt.title,
        heard: c?.heard ?? "",
        text,
        durationS: c?.seconds ?? 0,
        metrics: metricsFor(text, c),
        provider: c?.heard ? c.provider : "typed",
        logTime,
      },
      blob: c?.blob ?? null,
      keepAudio,
    });
    if (ok) onDone?.();
  };

  if (send.marked) {
    return (
      <div className="space-y-6">
        {capture.capture?.url && <audio controls src={capture.capture.url} className="w-full max-w-lg" aria-label="Nghe lại bản ghi" />}
        <SpeakingFeedbackView
          feedback={send.marked.feedback}
          text={text.trim()}
          corrected={send.marked.corrected}
          metrics={metricsFor(text, capture.capture)}
          pronunciation={send.pronunciation}
          pronunciationNote={send.pronunciationNote}
          id={send.id}
        />
        {send.notice && <p className="text-sm">{send.notice}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => {
              send.reset();
              capture.reset();
              setText("");
            }}
          >
            Nói lại câu này
          </Button>
          <Button asChild variant="outline">
            <Link href="/speaking/history">Xem lịch sử nói</Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            Lượt phân tích hôm nay: {send.marked.used}/{send.marked.limit}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {(prompt.part === 2 || prompt.hints.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {prompt.part === 2 &&
            (preparing ? (
              <p role="timer" className="flex items-center gap-2 rounded-lg bg-butter-soft px-3 py-2 font-medium text-butter-ink">
                <Timer className="size-4" aria-hidden /> Còn {clockText(left)} để chuẩn bị
                <Button size="sm" variant="outline" onClick={() => setPreparing(false)}>
                  Bỏ qua
                </Button>
              </p>
            ) : (
              <Button variant="outline" disabled={recording} onClick={() => setPreparing(true)}>
                <Timer aria-hidden /> Bấm giờ chuẩn bị 1 phút
              </Button>
            ))}
          {prompt.hints.length > 0 && (
            <Button variant="outline" aria-expanded={hints} aria-controls={`${uid}-hints`} onClick={() => setHints((h) => !h)}>
              <Lightbulb aria-hidden /> {hints ? "Ẩn gợi ý từ vựng" : "Gợi ý từ vựng"}
            </Button>
          )}
        </div>
      )}
      <ul id={`${uid}-hints`} hidden={!hints} className="grid gap-x-6 gap-y-1 rounded-xl bg-sage-soft p-4 sm:grid-cols-2">
        {prompt.hints.map((h) => (
          <li key={h.en} className="flex items-center gap-1">
            <SpeakButton text={h.en} />
            <span>
              <span lang="en" className="font-medium">
                {h.en}
              </span>
              : {h.vi}
            </span>
          </li>
        ))}
      </ul>

      <section aria-label="Ghi âm" className="space-y-4 rounded-xl border bg-card p-5">
        {methods.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Cách trả lời">
            {methods.map((m) => (
              <Button key={m} size="sm" variant={m === method ? "default" : "outline"} aria-pressed={m === method} disabled={recording} onClick={() => setPicked(m)}>
                {m === "dictate" ? "Nói, máy ghi chữ" : "Ghi âm rồi tự gõ lại"}
              </Button>
            ))}
          </div>
        )}
        <RecorderPanel capture={capture} method={method} limit={prompt.part === 2 ? 120 : undefined} />
        {METHOD_NOTE[method] && <p className="text-sm text-muted-foreground">{METHOD_NOTE[method]}</p>}
      </section>

      <div className="space-y-2">
        <label htmlFor={`${uid}-text`} className="text-lg font-semibold">
          Văn bản bài nói
        </label>
        <textarea
          id={`${uid}-text`}
          lang="en"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          maxLength={8000}
          spellCheck={false}
          disabled={send.busy}
          className="w-full rounded-xl border bg-card p-4 leading-7 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        <p className="text-sm text-muted-foreground">
          {words} từ. Chỉ sửa chỗ máy nghe nhầm; đừng sửa lỗi ngữ pháp của mình, để AI chỉ ra giúp bạn.
          {capture.capture?.heard && text.trim() !== capture.capture.heard && (
            <>
              {" "}
              <button type="button" className="font-medium underline underline-offset-4" onClick={() => setText(capture.capture!.heard)}>
                Lấy lại bản máy nghe được
              </button>
            </>
          )}
        </p>
      </div>

      {capture.capture?.blob && caps?.signedIn && (
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={keepAudio} onChange={(e) => setKeepAudio(e.target.checked)} className="size-4" />
          Lưu bản ghi âm vào lịch sử (chỉ mình bạn nghe được, xoá lúc nào cũng được)
        </label>
      )}

      {caps && !caps.ai && (
        <Callout tone="info" title="Phân tích AI chưa được bật trên máy chủ này">
          Bạn vẫn ghi âm, nghe lại{caps.signedIn ? " và lưu bài nói" : ""} được. Xem trước dạng phân tích ở{" "}
          <Link href="/speaking/demo" className="font-medium underline underline-offset-4">
            bản demo có nhãn
          </Link>
          .
        </Callout>
      )}

      {send.error && (
        <div role="alert" className="rounded-xl border border-blush-ink/30 bg-blush-soft p-4 text-blush-ink">
          <p>{send.error.message}</p>
        </div>
      )}
      {send.notice && <p className="text-sm">{send.notice}</p>}

      <div className="flex flex-wrap items-center gap-3">
        {caps && !caps.signedIn ? (
          <>
            <Button asChild>
              <Link href={loginHref}>Đăng nhập để lưu và nhận phân tích</Link>
            </Button>
            {onDone && (
              <Button variant="outline" onClick={onDone}>
                Tôi đã nói xong
              </Button>
            )}
          </>
        ) : send.phase === "saved" && send.id ? (
          <>
            {!send.error && <p className="font-medium">Đã lưu bài nói.</p>}
            {send.error && (
              <Button onClick={() => void send.mark(send.id!)}>Thử phân tích lại</Button>
            )}
            <Button asChild variant="outline">
              <Link href={`/speaking/history/${send.id}`}>Mở trong lịch sử</Link>
            </Button>
          </>
        ) : (
          <Button onClick={() => void submit()} disabled={!caps || send.busy || recording || capture.state === "processing" || words === 0}>
            {send.busy && <Loader2 className="animate-spin" aria-hidden />}
            {send.busy ? PHASE_LABEL[send.phase] : caps && !caps.ai ? "Lưu vào lịch sử" : "Gửi phân tích"}
          </Button>
        )}
      </div>
    </div>
  );
}
