import type { Metadata } from "next";

import { ExamList } from "@/components/exam/exam-list";
import { PageHeader } from "@/components/layout/page-header";
import { EXAMS } from "@/data/exams";
import { STAGES } from "@/data/levels";
import { sectionQuestions, totalMinutes } from "@/lib/exam";

export const metadata: Metadata = { title: "Thi thử" };

export default function Page() {
  const exams = EXAMS.map(({ id, level, sections }) => ({
    id,
    level,
    mark: STAGES.find((stage) => stage.level === level)?.mark ?? "",
    questions: sections.flatMap(sectionQuestions).length,
    minutes: totalMinutes(sections),
  }));
  return (
    <>
      <PageHeader
        title="Thi thử"
        description="Mỗi cấp HSK 1–6 có hai đề, HSK 7–9 có một đề, đủ số câu, dạng câu và thời gian như đề HSK mới. Nộp bài xong có điểm và giải thích từng câu."
      />
      <ExamList exams={exams} />
    </>
  );
}
