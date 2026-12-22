"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, Volume2 } from "lucide-react";

import { Callout } from "@/components/content/callout";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { turnsText } from "@/lib/ai/speaking-schema";
import { nextExaminerQuestion } from "@/lib/learning/speaking-actions";
import { speak } from "@/lib/speech";
import type { PaperPrompt } from "@/lib/speaking/content";
import { countWords, mergeMetrics } from "@/lib/speaking/core";
import { choosePrompts, examinerPaper, mockPaper, type Step } from "@/lib/speaking/paper";

import { RecorderPanel } from "./recorder-panel";
import { SpeakingFeedbackView } from "./speaking-feedback";
import { clockText, metricsFor, useAnswerCapture, type Capture } from "./use-answer-capture";
import { useCapabilities, useCaptureMethods } from "./use-capabilities";
import { useCountdown } from "./use-countdown";
import { PHASE_LABEL, useSubmission } from "./use-submission";

interface Turn {
  part: 1 | 2 | 3;
  question: string;
  answer: string;
  capture: Capture | null;
  /** Own object URL: the recorder drops its URL when the next answer starts. */
  url: string | null;
}

type Stage = "intro" | "asking" | "prep" | "answering" | "failed" | "review";

/** Reads a question aloud and resolves when it is over, or at once if the device cannot speak. */
const say = (text: string) =>
  new Promise<void>((resolve) => speak(text, { rate: 0.95, onEnd: resolve, onProblem: () => resolve() }));

/**
 * A timed session through Parts 1–3. "mock" asks fixed questions from the
 * bank; "examiner" lets the AI write each follow-up from the conversation.
 */
export function SpeakingSession({ mode, prompts }: { mode: "mock" | "examiner"; prompts: PaperPrompt[] }) {
  const caps = useCapabilities();
  const [method] = useCaptureMethods(caps);
  const capture = useAnswerCapture(method);
  const send = useSubmission(caps);
  const [stage, setStage] = useState<Stage>("intro");
  const [steps, setSteps] = useState<Step[]>([]);
  const [at, setAt] = useState(0);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [failure, setFailure] = useState("");
  const run = useRef(0);
  const urls = useRef<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(
    () => () => {
      run.current++;
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );
  useEffect(() => {
    if (stage === "review") heading.current?.focus();
  }, [stage]);

  const step = steps[at];

  /** Shows and reads question `n`, then opens the microphone (after the preparation minute in Part 2). */
  const ask = async (n: number, list: Step[], done: Turn[]) => {
    const mine = ++run.current;
    const s = list[n];
    setAt(n);
    setQuestion("");
    setStage("asking");
    let text = s.question;
    if (text === null) {
      const res = await nextExaminerQuestion({
        part: s.part,
        topic: s.topic,
        history: done.map((t) => ({ question: t.question, answer: t.answer })),
      }).catch(() => ({ ok: false as const, message: "Mất kết nối." }));
      if (mine !== run.current) return;
      if (!res.ok) {
        setFailure(res.message);
        setStage("failed");
        return;
      }
      text = res.question;
    }
    setQuestion(text);
    await say(text);
    if (mine !== run.current) return;
    if (s.prep > 0) setStage("prep");
    else await answer();
  };

  const answer = async () => {
    setStage("answering");
    if (method !== "none") await capture.start();
  };

  const finish = async () => {
    if (method === "none") return;
    const c = capture.state === "recording" || capture.state === "paused" ? await capture.stop() : capture.capture;
    const url = c?.blob ? URL.createObjectURL(c.blob) : null;
    if (url) urls.current.push(url);
    const next: Turn[] = [...turns, { part: step.part, question, answer: c?.heard ?? "", capture: c, url }];
    setTurns(next);
    if (at + 1 < steps.length) await ask(at + 1, steps, next);
    else setStage("review");
  };

  const prepLeft = useCountdown(step?.prep || 60, stage === "prep", () => void answer());
  const recording = stage === "answering" && capture.state === "recording";
  const answerLeft = useCountdown(step?.limit ?? 60, recording, () => void finish());

  if (!caps) return <Skeleton className="h-64 w-full" />;

  if (mode === "examiner" && !(caps.ai && caps.signedIn)) {
    return (
      <EmptyState
        icon={Mic}
        title={caps.ai ? "Cần đăng nhập để nói chuyện với giám khảo AI" : "Giám khảo AI chưa được bật"}
        description={
          caps.ai
            ? "Mỗi câu hỏi tiếp theo do AI viết từ câu trả lời của bạn nên cần tài khoản để tính lượt dùng."
            : "Máy chủ này chưa có khoá API cho AI, nên không thể hỏi tiếp theo câu trả lời của bạn. Bạn có thể thi thử với câu hỏi có sẵn."
        }
        action={
          <Button asChild>
            <Link href={caps.ai ? "/login?next=/speaking/examiner" : "/speaking/mock"}>{caps.ai ? "Đăng nhập" : "Vào thi thử"}</Link>
          </Button>
        }
      />
    );
  }

  if (stage === "intro") {
    const begin = () => {
      const chosen = choosePrompts(prompts);
      const list = mode === "mock" ? mockPaper(chosen) : examinerPaper(chosen);
      setSteps(list);
      setTurns([]);
      send.reset();
      capture.reset();
      void ask(0, list, []);
    };
    return (
      <section className="space-y-5 rounded-xl border bg-card p-6">
        <h2 className="text-xl font-semibold">Trước khi bắt đầu</h2>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed">
          <li>Khoảng {mode === "mock" ? "11–14" : "12–15"} phút, đủ ba phần. Part 2 có 1 phút chuẩn bị và tối đa 2 phút nói.</li>
          <li>Máy đọc câu hỏi rồi tự mở micro. Nói xong, bấm “Xong câu này”; hết giờ thì máy tự chuyển câu.</li>
          <li>Không có gợi ý từ vựng và không sửa lỗi giữa chừng. Nhận xét chung có ở cuối bài.</li>
          {mode === "examiner" && (
            <li>
              Đây là hội thoại theo lượt, không phải gọi thoại thời gian thực: AI đọc văn bản câu trả lời rồi viết câu hỏi tiếp, giọng đọc là
              giọng của thiết bị. AI không ngắt lời bạn.
            </li>
          )}
          {method === "dictate" && <li>Trên điện thoại này, máy chỉ ghi chữ, không lưu được âm thanh.</li>}
          {method === "record" && <li>Trình duyệt này không tự ghi chữ. Cuối bài bạn nghe lại và gõ câu trả lời.</li>}
        </ul>
        {method === "none" ? (
          <Callout tone="warning" title="Trình duyệt này không ghi âm được">
            Hãy mở trang bằng Chrome, Edge hoặc Safari bản mới để làm bài nói có giờ.
          </Callout>
        ) : mode === "examiner" && method === "record" ? (
          <Callout tone="warning" title="Trình duyệt này không nhận dạng được giọng nói">
            Giám khảo AI cần đọc câu trả lời để hỏi tiếp. Hãy dùng Chrome, Edge hoặc Safari, hoặc làm bài thi thử.
          </Callout>
        ) : (
          <Button size="lg" onClick={begin}>
            <Mic aria-hidden /> {mode === "mock" ? "Bắt đầu thi thử" : "Bắt đầu hội thoại"}
          </Button>
        )}
        {!caps.signedIn && (
          <p className="text-sm text-muted-foreground">
            Bạn chưa đăng nhập: vẫn thi và nghe lại được, nhưng bài không được lưu và không có nhận xét.{" "}
            <Link href={`/login?next=/speaking/${mode}`} className="font-medium underline underline-offset-4">
              Đăng nhập
            </Link>
          </p>
        )}
      </section>
    );
  }

  if (stage !== "review") {
    return (
      <section className="space-y-6 rounded-xl border bg-card p-6" aria-label="Phiên nói">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge variant="butter">Part {step.part}</Badge>
          <p className="text-sm text-muted-foreground">
            Câu {at + 1}/{steps.length}
          </p>
        </div>

        <div className="min-h-28 space-y-3" aria-live="polite">
          {question ? (
            <p lang="en" className="text-2xl leading-relaxed font-medium">
              {question}
            </p>
          ) : (
            stage === "asking" && (
              <p className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="size-5 animate-spin" aria-hidden /> Giám khảo AI đang nghĩ câu hỏi tiếp…
              </p>
            )
          )}
          {step.cueCard.length > 0 && question && (
            <ul lang="en" className="list-disc space-y-1 pl-6 text-lg">
              {step.cueCard.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          )}
        </div>

        {stage === "asking" && question && (
          <p className="flex items-center gap-2 text-muted-foreground">
            <Volume2 className="size-5" aria-hidden /> Đang đọc câu hỏi…
          </p>
        )}
        {stage === "prep" && (
          <div className="flex flex-wrap items-center gap-4">
            <p role="timer" className="text-3xl font-semibold tabular-nums">
              {clockText(prepLeft)}
            </p>
            <p>để chuẩn bị. Bạn có thể ghi ý ra giấy.</p>
            <Button variant="outline" onClick={() => void answer()}>
              Nói luôn
            </Button>
          </div>
        )}
        {stage === "answering" && (
          <div className="space-y-4">
            {recording && (
              <div className="flex flex-wrap items-center gap-4">
                <span className="size-3 rounded-full bg-destructive motion-safe:animate-pulse" aria-hidden />
                <p role="timer" className="text-3xl font-semibold tabular-nums">
                  {clockText(answerLeft)}
                </p>
                <Button onClick={() => void finish()}>
                  <Square aria-hidden /> Xong câu này
                </Button>
              </div>
            )}
            {capture.state === "starting" && <p>Đang mở micro…</p>}
            {capture.state === "processing" && (
              <p className="flex items-center gap-2">
                <Loader2 className="size-5 animate-spin" aria-hidden /> Đang ghi lại câu trả lời…
              </p>
            )}
            {capture.error && <RecorderPanel capture={capture} method={method} />}
            {capture.error && (
              <Button variant="outline" onClick={() => setStage("review")} disabled={!turns.length}>
                Kết thúc và xem các câu đã nói
              </Button>
            )}
          </div>
        )}
        {stage === "failed" && (
          <div role="alert" className="space-y-3 rounded-xl bg-blush-soft p-4 text-blush-ink">
            <p>Chưa lấy được câu hỏi tiếp theo. {failure}</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void ask(at, steps, turns)}>Thử lại</Button>
              <Button variant="outline" onClick={() => setStage("review")} disabled={!turns.length}>
                Kết thúc và nhận xét các câu đã nói
              </Button>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            run.current++;
            window.speechSynthesis?.cancel();
            capture.reset();
            setStage(turns.length ? "review" : "intro");
          }}
        >
          Dừng bài nói
        </Button>
      </section>
    );
  }

  const text = turnsText(turns);
  const metrics = mergeMetrics(turns.flatMap((t) => metricsFor(t.answer, t.capture) ?? []));
  const submit = () =>
    void send.submit({
      data: {
        mode,
        title: `${mode === "mock" ? "Thi thử" : "Giám khảo AI"}: ${[...new Set(steps.slice(0, turns.length).map((s) => s.topic))].join(", ")}`.slice(0, 200),
        heard: "",
        text,
        turns: turns
          .filter((t) => t.answer.trim())
          .map((t) => ({ part: t.part, question: t.question, answer: t.answer, heard: t.capture?.heard ?? "", blob: t.capture?.blob })),
        durationS: turns.reduce((s, t) => s + (t.capture?.seconds ?? 0), 0),
        metrics,
        provider: turns.some((t) => t.capture?.provider === "azure") ? "azure" : turns.some((t) => t.capture?.heard) ? "browser" : "typed",
        logTime: true,
      },
      blob: null,
      keepAudio: true,
    });

  return (
    <div className="space-y-6">
      <h2 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
        Bạn đã nói xong
      </h2>
      {send.marked && (
        <SpeakingFeedbackView
          feedback={send.marked.feedback}
          text={text}
          corrected={send.marked.corrected}
          metrics={metrics}
          pronunciation={send.pronunciation}
          pronunciationNote={send.pronunciationNote}
          id={send.id}
        />
      )}
      {!send.marked && (
        <p>Nghe lại từng câu và sửa chỗ máy nghe nhầm. Đừng sửa lỗi ngữ pháp của mình, để nhận xét được đúng.</p>
      )}
      <ol className="space-y-4">
        {turns.map((t, i) => (
          <li key={i} className="space-y-3 rounded-xl border bg-card p-5">
            <p className="font-medium">
              <span className="text-muted-foreground">Part {t.part} · </span>
              <span lang="en">{t.question}</span>
            </p>
            {t.url && <audio controls src={t.url} className="w-full max-w-lg" aria-label={`Nghe lại câu ${i + 1}`} />}
            {t.capture?.problem && <p className="text-sm">{t.capture.problem}</p>}
            {send.marked ? (
              <p lang="en" className="leading-7">
                {t.answer}
              </p>
            ) : (
              <textarea
                lang="en"
                aria-label={`Câu trả lời ${i + 1}`}
                value={t.answer}
                rows={3}
                maxLength={5000}
                spellCheck={false}
                disabled={send.busy || send.phase === "saved"}
                onChange={(e) => setTurns((all) => all.map((x, n) => (n === i ? { ...x, answer: e.target.value } : x)))}
                className="w-full rounded-lg border bg-background p-3 leading-7 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            )}
          </li>
        ))}
      </ol>
      {send.error && (
        <p role="alert" className="rounded-xl bg-blush-soft p-4 text-blush-ink">
          {send.error.message}
        </p>
      )}
      {send.notice && <p className="text-sm">{send.notice}</p>}
      {!caps.ai && caps.signedIn && <p className="text-sm">Phân tích AI chưa được bật trên máy chủ này; bài vẫn được lưu để bạn nghe lại.</p>}
      <div className="flex flex-wrap items-center gap-3">
        {caps.signedIn ? (
          send.phase === "saved" && send.id ? (
            <>
              {send.error && <Button onClick={() => void send.mark(send.id!)}>Thử phân tích lại</Button>}
              <Button asChild variant="outline">
                <Link href={`/speaking/history/${send.id}`}>Đã lưu, mở trong lịch sử</Link>
              </Button>
            </>
          ) : (
            !send.marked && (
              <Button onClick={submit} disabled={send.busy || countWords(text) === 0}>
                {send.busy && <Loader2 className="animate-spin" aria-hidden />}
                {send.busy ? PHASE_LABEL[send.phase] : caps.ai ? "Nhận đánh giá tổng thể" : "Lưu bài nói"}
              </Button>
            )
          )
        ) : (
          <Button asChild>
            <Link href={`/login?next=/speaking/${mode}`}>Đăng nhập để lần sau có nhận xét</Link>
          </Button>
        )}
        <Button variant="outline" disabled={send.busy} onClick={() => setStage("intro")}>
          Làm bài mới
        </Button>
      </div>
    </div>
  );
}
