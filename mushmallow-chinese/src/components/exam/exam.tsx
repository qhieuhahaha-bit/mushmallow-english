"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";

import { VoiceNotice } from "@/components/chinese/speak-button";
import { ExamQuestion } from "@/components/exam/exam-question";
import { ExamResult } from "@/components/exam/exam-result";
import { Button } from "@/components/ui/button";
import { formatClock, PASS_PERCENT, totalMinutes } from "@/lib/exam";
import {
  answerQuestion,
  countPlay,
  MAX_PLAYS,
  runSections,
  startExam,
  submitSection,
  tickExam,
  useExamRuns,
  type ExamRun,
} from "@/lib/exam-run";
import { useVoiceStatus } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { ExamSection, MockExam } from "@/types/exam";

function Intro({ exam }: { exam: MockExam }) {
  const voice = useVoiceStatus();
  const silent = voice === "missing" || voice === "unsupported";
  const sections = exam.sections.filter((section) => !silent || section.id !== "listening");
  return (
    <section className="rounded-xl border bg-card p-6">
      <h2 className="text-xl font-semibold">Trước khi bắt đầu</h2>
      <dl className="mt-4 grid max-w-md gap-2">
        {sections.map((section) => (
          <div key={section.id} className="flex justify-between gap-4">
            <dt>{section.title}</dt>
            <dd className="text-muted-foreground tabular-nums">
              {section.questions.length} câu, {section.minutes} phút
            </dd>
          </div>
        ))}
      </dl>
      <ul className="mt-5 grid max-w-prose list-disc gap-1.5 pl-5">
        {!silent && <li>Mỗi câu nghe được phát tối đa {MAX_PLAYS} lần.</li>}
        {sections.length > 1 && <li>Đã sang phần sau thì không quay lại phần trước.</li>}
        <li>Hết giờ thì bài tự nộp. Tải lại trang không mất bài, nhưng đồng hồ vẫn chạy.</li>
        <li>Đạt khi đúng từ {PASS_PERCENT}% trở lên.</li>
      </ul>
      {silent && (
        <div className="mt-5 grid gap-2">
          <VoiceNotice />
          <p>Nếu thi bây giờ, đề sẽ bỏ phần nghe.</p>
        </div>
      )}
      <Button size="lg" className="mt-6" disabled={voice === "loading"} onClick={() => startExam(exam, !silent)}>
        {voice === "loading" ? (
          "Đang kiểm tra giọng đọc…"
        ) : (
          <>
            Bắt đầu, {totalMinutes(sections)} phút <ArrowRight />
          </>
        )}
      </Button>
    </section>
  );
}

function Countdown({ exam, deadline }: { exam: MockExam; deadline: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      tickExam(exam);
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [exam]);
  const left = deadline - now;
  return (
    <p
      role="timer"
      aria-label="Thời gian còn lại"
      className={cn("flex items-center gap-1.5 text-xl font-semibold tabular-nums", left <= 60_000 && "text-seal")}
    >
      <Clock className="size-5" aria-hidden /> {formatClock(left)}
    </p>
  );
}

function Section({ exam, run, section, last }: { exam: MockExam; run: ExamRun; section: ExamSection; last: boolean }) {
  const [index, setIndex] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const { questions } = section;
  const question = questions[index]!;
  const missing = questions.filter((q) => run.answers[q.id] === undefined).length;
  const submitLabel = last ? "Nộp bài" : "Sang phần đọc";

  const go = (to: number) => {
    setIndex(to);
    setConfirming(false);
  };
  const submit = () => {
    submitSection(exam, section.id);
    window.scrollTo({ top: 0 });
  };

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">{section.title}</h2>
        <Countdown exam={exam} deadline={run.deadline} />
      </div>
      <nav aria-label="Các câu hỏi" className="mb-4 flex flex-wrap gap-1.5">
        {questions.map((q, i) => {
          const answered = run.answers[q.id] !== undefined;
          return (
            <button
              key={q.id}
              type="button"
              aria-current={i === index ? "step" : undefined}
              aria-label={`Câu ${i + 1}, ${answered ? "đã làm" : "chưa làm"}`}
              onClick={() => go(i)}
              className={cn(
                "size-10 rounded-lg border bg-card font-medium tabular-nums transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60",
                answered && "border-transparent bg-primary text-primary-foreground",
                i === index && "ring-2 ring-foreground",
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </nav>
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <p className="mb-4 text-muted-foreground tabular-nums">
          Câu {index + 1}/{questions.length}
        </p>
        <ExamQuestion
          key={question.id}
          question={question}
          pinyin={exam.level <= 2}
          chosen={run.answers[question.id]}
          plays={run.plays[question.id] ?? 0}
          onPlay={() => countPlay(exam, section.id, question.id)}
          onChoose={(option) => answerQuestion(exam, section.id, question.id, option)}
        />
      </div>
      {confirming ? (
        <div role="alertdialog" aria-label="Xác nhận nộp" className="mt-4 rounded-xl border-2 border-seal p-4">
          <p className="font-medium">
            Còn {missing} câu chưa làm. Bạn vẫn muốn {last ? "nộp bài" : "sang phần đọc"}?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button autoFocus variant="outline" onClick={() => setConfirming(false)}>
              Làm tiếp
            </Button>
            <Button onClick={submit}>{submitLabel}</Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex justify-between gap-3">
          <Button size="lg" variant="outline" disabled={index === 0} onClick={() => go(index - 1)}>
            <ArrowLeft /> Trước
          </Button>
          {index + 1 < questions.length ? (
            <Button size="lg" onClick={() => go(index + 1)}>
              Sau <ArrowRight />
            </Button>
          ) : (
            <Button size="lg" onClick={() => (missing > 0 ? setConfirming(true) : submit())}>
              {submitLabel}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

export function Exam({ exam }: { exam: MockExam }) {
  const runs = useExamRuns();
  if (!runs) return <div className="min-h-80" aria-busy />;
  const run = runs[exam.id];
  if (!run) return <Intro exam={exam} />;
  const sections = runSections(exam, run);
  const section = sections[run.current];
  if (run.finishedAt !== null || !section) return <ExamResult exam={exam} run={run} />;
  return (
    <Section key={section.id} exam={exam} run={run} section={section} last={run.current === sections.length - 1} />
  );
}
