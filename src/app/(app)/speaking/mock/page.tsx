import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/speaking/back-link";
import { SpeakingSession } from "@/components/speaking/speaking-session";
import { paperPrompts } from "@/lib/speaking/content";

export const metadata: Metadata = { title: "Thi thử Speaking" };

export default function Page() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <BackLink />
      <PageHeader eyebrow="Speaking Studio" title="Thi thử Speaking" description="Một bài đủ ba phần với câu hỏi lấy ngẫu nhiên từ ngân hàng đề. Có giờ, không gợi ý từ vựng." />
      <SpeakingSession mode="mock" prompts={paperPrompts()} />
    </div>
  );
}
