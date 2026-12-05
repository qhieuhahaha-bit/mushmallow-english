import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ComingSoon } from "@/components/states/coming-soon";

export const metadata: Metadata = { title: "Test Center" };

export default function Page() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Luyện tập"
        title="Test Center"
        description="Đề kiểm tra cho English Foundation và IELTS, có đồng hồ, chấm điểm tự động, đáp án và giải thích."
      />
      <ComingSoon
        phase={5}
        features={[
          "Đề giữa kì 1, cuối kì 1, giữa kì 2, cuối kì 2 và đề tổng quát cho từng lớp",
          "Đề IELTS Listening, Reading, Writing, Speaking và Full Mock Test",
          "Tự lưu bài khi đang làm, mất mạng không mất bài",
          "Lịch sử kết quả và bản đồ điểm mạnh, điểm yếu theo chủ điểm",
        ]}
      />
    </div>
  );
}
