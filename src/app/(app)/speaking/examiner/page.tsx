import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/speaking/back-link";
import { SpeakingSession } from "@/components/speaking/speaking-session";
import { paperPrompts } from "@/lib/speaking/content";

export const metadata: Metadata = { title: "Giám khảo AI" };

export default function Page() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <BackLink />
      <PageHeader eyebrow="Speaking Studio" title="Giám khảo AI" description="Hội thoại theo lượt: AI nhớ những gì bạn đã nói và hỏi tiếp từ đó, nhận xét sau khi kết thúc." />
      <SpeakingSession mode="examiner" prompts={paperPrompts()} />
    </div>
  );
}
