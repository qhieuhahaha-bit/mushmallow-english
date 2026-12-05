import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ComingSoon } from "@/components/states/coming-soon";

export const metadata: Metadata = { title: "Trò chơi ôn tập" };

export default function Page() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Luyện tập"
        title="Trò chơi ôn tập"
        description="Ôn từ vựng, ngữ pháp, collocation và phrasal verb bằng trò chơi."
      />
      <ComingSoon
        phase={6}
        features={[
          "Flashcards, Word Matching, Multiple Choice, Fill in the Blanks, Sentence Building",
          "Word Scramble, Spelling Challenge, Grammar Challenge, Listening Quiz, Vocabulary Race",
          "Điểm thưởng (XP), chuỗi ngày học, cấp độ và thống kê kết quả",
        ]}
      />
    </div>
  );
}
