import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ComingSoon } from "@/components/states/coming-soon";

export const metadata: Metadata = { title: "Ôn tập hôm nay" };

export default function Page() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Luyện tập"
        title="Ôn tập hôm nay"
        description="Flashcard ôn tập ngắt quãng: hệ thống nhắc đúng lúc bạn sắp quên."
      />
      <ComingSoon
        phase={4}
        features={[
          "Thuật toán FSRS tính lịch ôn cho từng từ",
          "Đánh giá mức nhớ: Quên / Khó / Nhớ / Dễ",
          "Dùng được khi không có mạng (Phase 9)",
        ]}
      />
    </div>
  );
}
