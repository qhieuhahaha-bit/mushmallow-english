"use client";

import { GuideLink } from "@/components/handbook/guide-link";
import { openMistakes, useProgress } from "@/lib/progress";

/** Way to the notebook of mistakes, with how much there is to do. */
export function MistakesCard() {
  const progress = useProgress();
  const count = progress ? openMistakes(progress).length : 0;
  return (
    <div className="mt-6">
      <GuideLink
        href="/on-tap/cau-sai"
        guide={{
          title: count > 0 ? `Sổ câu sai: ${count.toLocaleString("vi-VN")} câu` : "Sổ câu sai",
          mark: "错",
          summary: "Câu làm sai ở bài tập, cẩm nang và đề thi thử, gom lại để làm đến khi đúng.",
        }}
      />
    </div>
  );
}
