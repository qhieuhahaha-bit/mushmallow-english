import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ComingSoon } from "@/components/states/coming-soon";

export const metadata: Metadata = { title: "Sổ lỗi sai" };

export default function Page() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Cá nhân"
        title="Sổ lỗi sai"
        description="Mọi câu làm sai được lưu lại để ôn tập đúng chỗ còn yếu."
      />
      <ComingSoon
        phase={8}
        features={[
          "Tự động lưu câu sai từ bài tập và đề kiểm tra",
          "Nhóm lỗi theo chủ điểm ngữ pháp, từ vựng, kỹ năng",
          "Lịch ôn lại và đánh dấu đã khắc phục",
        ]}
      />
    </div>
  );
}
