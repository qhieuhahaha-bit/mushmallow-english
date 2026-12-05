import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ComingSoon } from "@/components/states/coming-soon";

export const metadata: Metadata = { title: "Sổ từ vựng" };

export default function Page() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Cá nhân"
        title="Sổ từ vựng"
        description="Lưu các từ, collocation và phrasal verb bạn muốn nhớ, kèm ghi chú riêng."
      />
      <ComingSoon
        phase={4}
        features={[
          "Thêm từ từ bất kỳ bài học nào",
          "Ghi chú, gắn thẻ, lọc theo chủ đề",
          "Ôn các từ trong sổ bằng flashcard",
        ]}
      />
    </div>
  );
}
