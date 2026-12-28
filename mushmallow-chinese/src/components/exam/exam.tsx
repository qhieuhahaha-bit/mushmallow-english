"use client";

import { ArrowRight } from "lucide-react";

import { VoiceNotice } from "@/components/chinese/speak-button";
import { ExamPaper } from "@/components/exam/exam-paper";
import { ExamResult } from "@/components/exam/exam-result";
import { Button } from "@/components/ui/button";
import { PASS_PERCENT, SECTION_TITLES, sectionQuestions, totalMinutes } from "@/lib/exam";
import { runSections, startExam, useExamRuns } from "@/lib/exam-run";
import { useVoiceStatus } from "@/lib/speech";
import type { MockExam } from "@/types/exam";

function Intro({ exam }: { exam: MockExam }) {
  const voice = useVoiceStatus();
  const silent = voice === "missing" || voice === "unsupported";
  const sections = exam.sections.filter((section) => !silent || section.id !== "listening");
  const writing = sections.some((section) => section.id === "writing");
  const speaking = sections.some((section) => section.id === "speaking");
  return (
    <section className="rounded-xl border bg-card p-6">
      <h2 className="text-xl font-semibold">Trước khi bắt đầu</h2>
      <dl className="mt-4 grid max-w-md gap-2">
        {sections.map((section) => (
          <div key={section.id} className="flex justify-between gap-4">
            <dt>{SECTION_TITLES[section.id]}</dt>
            <dd className="text-muted-foreground tabular-nums">
              {sectionQuestions(section).length} câu, {section.minutes} phút
            </dd>
          </div>
        ))}
      </dl>
      <ul className="mt-5 grid max-w-prose list-disc gap-1.5 pl-5">
        {!silent && (
          <li>
            Phần nghe tự phát lần lượt, mỗi câu {exam.audio.plays} lần, không tua lại được. Bạn hãy chuẩn bị tai nghe.
          </li>
        )}
        {sections.length > 1 && <li>Đã sang phần sau thì không quay lại phần trước.</li>}
        <li>Hết giờ thì bài tự nộp. Tải lại trang không mất bài, nhưng đồng hồ vẫn chạy.</li>
        {writing && exam.level > 2 && (
          <li>Câu {speaking ? "viết, dịch và nói" : "viết tự do"} do bạn tự chấm theo bài tham khảo sau khi nộp.</li>
        )}
        {speaking && <li>Phần dịch nói và phần nói cần micro để ghi âm. Bản ghi chỉ nằm trên máy bạn.</li>}
        <li>Mốc tham khảo để đạt là {PASS_PERCENT}%.</li>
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

export function Exam({ exam }: { exam: MockExam }) {
  const runs = useExamRuns();
  if (!runs) return <div className="min-h-80" aria-busy />;
  const run = runs[exam.id];
  if (!run) return <Intro exam={exam} />;
  const sections = runSections(exam, run);
  const section = sections[run.current];
  if (run.finishedAt !== null || !section) return <ExamResult exam={exam} run={run} />;
  return <ExamPaper key={section.id} exam={exam} run={run} section={section} next={sections[run.current + 1]} />;
}
