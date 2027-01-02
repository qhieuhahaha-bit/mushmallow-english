import type { Metadata } from "next";

import { GuideLink } from "@/components/handbook/guide-link";
import { PageHeader } from "@/components/layout/page-header";
import { StageList } from "@/components/stage-list";
import { STAGES } from "@/data/levels";

export const metadata: Metadata = { title: "HSK 1–9" };

export default function HskPage() {
  return (
    <>
      <PageHeader title="HSK 1–9" description="Chọn cấp độ để xem danh sách bài học." />
      <div className="mb-6">
        <GuideLink
          href="/kiem-tra-dau-vao"
          guide={{
            title: "Chưa biết nên học từ cấp nào?",
            mark: "测",
            summary: "Làm bài kiểm tra đầu vào, khoảng 5 đến 10 phút.",
          }}
        />
      </div>
      <StageList stages={STAGES.filter((stage) => stage.level !== null)} />
    </>
  );
}
