import type { Metadata } from "next";

import { ExamList } from "@/components/exam/exam-list";
import { PageHeader } from "@/components/layout/page-header";
import { EXAMS } from "@/data/exams";
import { STAGES } from "@/data/levels";
import { totalMinutes } from "@/lib/exam";

export const metadata: Metadata = { title: "Thi thử" };

export default function Page() {
  const exams = EXAMS.map(({ id, level, sections }) => ({
    id,
    level,
    mark: STAGES.find((stage) => stage.level === level)?.mark ?? "",
    questions: sections.reduce((sum, section) => sum + section.questions.length, 0),
    minutes: totalMinutes(sections),
  }));
  return (
    <>
      <PageHeader
        title="Thi thử"
        description="Đề rút gọn có tính giờ, gồm nghe hiểu, đọc hiểu và điền từ. Nộp bài xong có điểm và giải thích từng câu."
      />
      <ExamList exams={exams} />
    </>
  );
}
