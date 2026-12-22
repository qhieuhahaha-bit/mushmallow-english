"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Clock, Volume2 } from "lucide-react";

import { ExamGroup, instruction } from "@/components/exam/exam-group";
import { useRecording, type RecordingStatus } from "@/components/exam/use-recording";
import { Button } from "@/components/ui/button";
import { formatClock, isAnswered, questionNumber, SECTION_TITLES, sectionQuestions } from "@/lib/exam";
import { answerQuestion, submitSection, tickExam, type ExamRun } from "@/lib/exam-run";
import { cn } from "@/lib/utils";
import type { ExamQuestion, ExamSection, MockExam } from "@/types/exam";

function Countdown({ exam, deadline }: { exam: MockExam; deadline: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      tickExam(exam);
    }, 250);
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

function RecordingBar({
  status,
  question,
  resumed,
  onStart,
}: {
  status: RecordingStatus;
  question: ExamQuestion | null;
  resumed: boolean;
  onStart: () => void;
}) {
  if (status === "waiting") {
    return (
      <Button size="lg" className="mb-4 max-sm:w-full" onClick={onStart}>
        <Volume2 /> {resumed ? "Nghe tiếp" : "Bắt đầu nghe"}
      </Button>
    );
  }
  return (
    <p className="mb-4 flex items-center gap-2 rounded-lg bg-accent px-4 py-3 font-medium text-accent-foreground">
      <Volume2 className="size-5 shrink-0" aria-hidden />
      {!question
        ? "Đã phát hết. Còn thời gian thì bạn xem lại đáp án."
        : status === "playing"
          ? `Đang phát câu ${questionNumber(question)}`
          : `Chọn đáp án câu ${questionNumber(question)}`}
    </p>
  );
}

/** One section while the exam runs. */
export function ExamPaper({
  exam,
  run,
  section,
  next,
}: {
  exam: MockExam;
  run: ExamRun;
  section: ExamSection;
  next: ExamSection | undefined;
}) {
  const screens = section.parts.flatMap((part, partIndex) => part.groups.map((group) => ({ part, partIndex, group })));
  const questions = sectionQuestions(section);
  const recording = useRecording(exam, section, run.heard);
  const [confirming, setConfirming] = useState(false);
  // The page follows the recording; looking elsewhere lasts until the next question is played.
  const [visit, setVisit] = useState<{ screen: number; heard: number } | null>(null);
  const screenOf = (id: string) => screens.findIndex(({ group }) => group.questions.some((q) => q.id === id));
  const followed = recording.question
    ? screenOf(recording.question.id)
    : section.id === "listening"
      ? screens.length - 1
      : 0;
  const index = visit?.heard === run.heard ? visit.screen : followed;
  const { part, partIndex, group } = screens[index]!;

  const playing = recording.status === "waiting" ? null : (recording.question?.id ?? null);
  useEffect(() => {
    if (playing) document.getElementById(playing)?.scrollIntoView({ block: "nearest" });
  }, [playing]);

  const missing = questions.filter((q) => !isAnswered(q, run.answers)).length;
  const submitLabel = next ? `Sang phần ${SECTION_TITLES[next.id].toLowerCase()}` : "Nộp bài";
  const go = (screen: number, question?: ExamQuestion) => {
    setVisit({ screen, heard: run.heard });
    setConfirming(false);
    // After the new screen is drawn.
    if (question) setTimeout(() => document.getElementById(question.id)?.scrollIntoView({ block: "nearest" }));
    else window.scrollTo({ top: 0 });
  };
  const submit = () => {
    submitSection(exam, section.id);
    window.scrollTo({ top: 0 });
  };

  return (
    <section>
      <div className="sticky top-16 z-10 mb-2 flex items-center justify-between gap-4 bg-background py-2">
        <h2 className="text-xl font-semibold">{SECTION_TITLES[section.id]}</h2>
        <Countdown exam={exam} deadline={run.deadline} />
      </div>
      {section.id === "listening" && (
        <RecordingBar
          status={recording.status}
          question={recording.question}
          resumed={run.heard > 0}
          onStart={recording.start}
        />
      )}
      <nav aria-label="Các câu hỏi" className="mb-4 flex flex-wrap gap-1">
        {questions.map((question) => {
          const answered = isAnswered(question, run.answers);
          const shown = group.questions.includes(question);
          return (
            <button
              key={question.id}
              type="button"
              aria-current={shown ? "step" : undefined}
              aria-label={`Câu ${questionNumber(question)}, ${answered ? "đã làm" : "chưa làm"}`}
              onClick={() => go(screenOf(question.id), question)}
              className={cn(
                "size-9 rounded-lg border bg-card text-sm font-medium tabular-nums outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60",
                answered && "border-transparent bg-primary text-primary-foreground",
                shown && "ring-2 ring-foreground",
              )}
            >
              {questionNumber(question)}
            </button>
          );
        })}
      </nav>
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <p className="mb-5 text-muted-foreground">
          Phần {partIndex + 1}. {instruction(section.id, part)}
        </p>
        <ExamGroup
          key={group.questions[0]?.id}
          section={section.id}
          part={part}
          group={group}
          answers={run.answers}
          playing={playing}
          onAnswer={(questionId, answer) => answerQuestion(exam, section.id, questionId, answer)}
        />
      </div>
      {confirming ? (
        <div role="alertdialog" aria-label="Xác nhận nộp" className="mt-4 rounded-xl border-2 border-seal p-4">
          <p className="font-medium">
            {missing > 0 ? `Còn ${missing} câu chưa làm. ` : ""}
            {recording.question ? "Phần nghe chưa phát hết. " : ""}
            {next ? "Sang phần sau thì không quay lại được. Bạn vẫn muốn tiếp tục?" : "Bạn vẫn muốn nộp bài?"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button autoFocus variant="outline" onClick={() => setConfirming(false)}>
              Làm tiếp
            </Button>
            <Button onClick={submit}>{submitLabel}</Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap justify-between gap-3">
          <Button size="lg" variant="outline" disabled={index === 0} onClick={() => go(index - 1)}>
            <ArrowLeft /> Trước
          </Button>
          {index + 1 < screens.length ? (
            <Button size="lg" onClick={() => go(index + 1)}>
              Sau <ArrowRight />
            </Button>
          ) : (
            <Button size="lg" onClick={() => (missing > 0 || recording.question ? setConfirming(true) : submit())}>
              {submitLabel}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
