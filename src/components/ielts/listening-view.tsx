"use client";

import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Eye, EyeOff, Pause, Play, RotateCcw } from "lucide-react";

import { reportSpeechProblem } from "@/components/audio/speech-notice";
import { Callout } from "@/components/content/callout";
import type { Evidence } from "@/components/exercise/exercise-runner";
import { Button } from "@/components/ui/button";
import { useSpeechSupported } from "@/components/vocab/speak-button";
import type { PublicQuestion } from "@/lib/content/repository";
import type { Listening, StudyNotes as Notes } from "@/lib/content/schema";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";

import { gradeSet, QuestionPaper, usePractice } from "./practice";
import type { EvidenceHandle } from "./reading-view";
import { StudyNotes } from "./study-notes";

const SPEEDS = [0.75, 0.9, 1, 1.15] as const;
/** Words per minute of the browser voice at rate 1, used to estimate timestamps. */
const WPM = 165;

/** Stops the player that is speaking now; the browser has one voice queue for the whole page. */
let stopActive: (() => void) | null = null;

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * Player and transcript of one Listening section, read by the browser's own
 * voices. Each speaker gets a different voice (where the device has several)
 * and pitch. Timestamps in the transcript are estimates from word count and
 * speed. `ref.show(evidence)` opens the transcript at the answer and replays it.
 */
export function ListeningPlayer({
  listening,
  graded,
  aside,
  inline = false,
  ref,
}: {
  listening: Listening;
  graded: boolean;
  aside?: ReactNode;
  /** In a one-page school test: scrolls with the page, and the transcript opens only after submitting. */
  inline?: boolean;
  ref?: Ref<EvidenceHandle>;
}) {
  const supported = useSpeechSupported();
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.9);
  const [showTranscript, setShowTranscript] = useState(false);
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const run = useRef(0);
  const rows = useRef(new Map<string, HTMLElement>());

  const speakers = new Map(listening.speakers.map((s, i) => [s.id, { ...s, index: i }]));
  const segments = listening.segments;
  // When the voice cannot play, reading the transcript is the only way to do the part.
  const [failed, setFailed] = useState(false);
  const locked = inline && !graded && supported && !failed;

  const starts: number[] = [];
  segments.reduce((t, seg, i) => {
    starts[i] = t;
    return t + (seg.text.split(/\s+/).length / (WPM * speed)) * 60 + 0.6;
  }, 0);

  const stop = () => {
    run.current++;
    setPlaying(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  };

  useEffect(
    () => () => {
      // Leaving the page or the part stops the voice.
      run.current++;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );

  const playFrom = (start: number, only = false) => {
    stopActive?.();
    const token = ++run.current;
    stopActive = () => {
      if (token !== run.current) return;
      run.current++;
      setPlaying(false);
    };
    setPlaying(true);
    const step = (i: number) => {
      if (token !== run.current) return;
      if (i >= segments.length || (only && i > start)) {
        setPlaying(false);
        setCurrent(null);
        return;
      }
      setCurrent(i);
      const seg = segments[i];
      const who = speakers.get(seg.speaker)!;
      speak(seg.text, {
        accent: who.accent,
        rate: speed,
        pitch: who.gender === "male" ? 0.85 : 1.1,
        variant: who.index,
        onEnd: () => window.setTimeout(() => step(i + 1), 350),
        onProblem: (p) => {
          stop();
          setFailed(true);
          reportSpeechProblem(p);
        },
      });
    };
    step(start);
  };

  useImperativeHandle(ref, () => ({
    show: (e) => {
      setEvidence(e);
      setShowTranscript(true);
      const i = segments.findIndex((s) => s.id === e.ref);
      window.setTimeout(() => rows.current.get(e.ref)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
      if (i >= 0) playFrom(i, true);
    },
    clear: () => setEvidence(null),
  }));

  return (
    <section
      aria-label="Bài nghe"
      className={cn(
        "min-w-0 space-y-4 rounded-xl border bg-card p-5",
        !inline && "lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm leading-relaxed text-muted-foreground">{listening.contextVi}</p>
        {aside}
      </div>

      {!supported ? (
        <Callout tone="warning" title="Thiết bị không đọc được">
          Trình duyệt này không có giọng đọc. Hãy mở bằng Chrome, Edge hoặc Safari bản mới, hoặc bấm “Hiện transcript”
          để luyện đọc thay vì nghe.
        </Callout>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {playing ? (
            <Button onClick={stop} variant="sky">
              <Pause aria-hidden /> Tạm dừng
            </Button>
          ) : (
            <Button onClick={() => playFrom(current ?? 0)} variant="sky">
              <Play aria-hidden /> {current === null ? "Phát bài nghe" : "Nghe tiếp"}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => {
              stop();
              setCurrent(null);
              playFrom(0);
            }}
          >
            <RotateCcw aria-hidden /> Từ đầu
          </Button>
          <label className="flex items-center gap-2 text-sm">
            Tốc độ
            <select
              value={speed}
              onChange={(e) => {
                stop();
                setSpeed(Number(e.target.value) as (typeof SPEEDS)[number]);
              }}
              className="h-9 rounded-md border bg-card px-2"
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {current !== null && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Đang phát đoạn {current + 1}/{segments.length} · khoảng {mmss(starts[current])}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <p className="text-sm font-semibold">Transcript</p>
        {locked ? (
          <p className="text-sm text-muted-foreground">Mở sau khi nộp bài.</p>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setShowTranscript((v) => !v)}>
            {showTranscript ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {showTranscript ? "Ẩn transcript" : "Hiện transcript"}
          </Button>
        )}
      </div>
      {!showTranscript && !graded && !locked && (
        <p className="text-sm text-muted-foreground">Nên nghe và làm bài trước, rồi mới xem transcript để đối chiếu.</p>
      )}
      {showTranscript && !locked && (
        <ol lang="en" data-highlightable className="space-y-2">
          {segments.map((seg, i) => {
            const who = speakers.get(seg.speaker)!;
            const quote = evidence?.ref === seg.id ? evidence.quote : null;
            const at = quote ? seg.text.indexOf(quote) : -1;
            return (
              <li
                key={seg.id}
                ref={(el) => {
                  if (el) rows.current.set(seg.id, el);
                }}
                className={cn(
                  "scroll-mt-24 rounded-lg px-2 py-1.5",
                  current === i && "bg-sky-soft",
                  quote && "ring-2 ring-butter",
                )}
              >
                <button
                  type="button"
                  onClick={() => playFrom(i, true)}
                  disabled={!supported}
                  className="flex w-full gap-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  aria-label={`Nghe đoạn ${i + 1}`}
                >
                  <span className="w-10 shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums">
                    {mmss(starts[i])}
                  </span>
                  <span>
                    <span className="font-semibold">{who.name}: </span>
                    {at >= 0 && quote ? (
                      <>
                        {seg.text.slice(0, at)}
                        <mark className="rounded bg-butter px-0.5 text-foreground">{quote}</mark>
                        {seg.text.slice(at + quote.length)}
                      </>
                    ) : (
                      seg.text
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
      <p className="text-xs text-muted-foreground">
        Âm thanh do giọng đọc có sẵn của thiết bị tạo ra, nên chất lượng tuỳ máy. Mốc thời gian là ước lượng.
      </p>
    </section>
  );
}

/** IELTS Listening practice: the player beside the question paper. */
export function ListeningView({
  slug,
  listening,
  questions,
  study,
}: {
  slug: string;
  listening: Listening;
  questions: PublicQuestion[];
  study?: Notes;
}) {
  const [graded, setGraded] = useState(false);
  const player = useRef<EvidenceHandle>(null);
  const practice = usePractice(questions, gradeSet(slug), (r) => {
    setGraded(r !== null);
    if (!r) player.current?.clear();
  });

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <ListeningPlayer ref={player} listening={listening} graded={graded} />
        <section aria-labelledby="question-paper" className="min-w-0 space-y-4 rounded-xl border bg-card p-5">
          <h2 id="question-paper" className="font-semibold">
            Đề bài · Questions 1–{questions.length}
          </h2>
          <QuestionPaper
            practice={practice}
            onShowEvidence={(e) => player.current?.show(e)}
            evidenceLabel="Nghe lại đoạn này"
          />
        </section>
      </div>
      {study && (
        <StudyNotes notes={study} graded={graded} onShow={(e) => player.current?.show(e)} showLabel="Nghe đoạn này" />
      )}
    </>
  );
}
