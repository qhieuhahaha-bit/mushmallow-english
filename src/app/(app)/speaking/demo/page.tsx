import type { Metadata } from "next";
import Link from "next/link";

import { Callout } from "@/components/content/callout";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/speaking/back-link";
import { SpeakingFeedbackView } from "@/components/speaking/speaking-feedback";
import { Button } from "@/components/ui/button";
import { loadSpeakingDemo } from "@/lib/content/samples";

export const metadata: Metadata = { title: "Demo phân tích bài nói" };

export default function Page() {
  const demo = loadSpeakingDemo();
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <BackLink />
      <PageHeader eyebrow="Chế độ demo" title="Phân tích bài nói trông như thế nào" description="Bấm vào các chỗ tô màu để xem từng phần giải thích." />
      <Callout tone="warning" title="Đây là ví dụ soạn sẵn, không phải AI đang chấm">
        Câu trả lời, band và nhận xét dưới đây được viết sẵn để minh hoạ. Trang này không ghi âm, không phân tích và không lưu gì vào tài khoản
        của bạn.
      </Callout>
      <p>
        <span className="text-muted-foreground">Câu hỏi: </span>
        <span lang="en" className="text-lg font-medium">
          {demo.question}
        </span>
      </p>
      <SpeakingFeedbackView
        feedback={demo.feedback}
        text={demo.text}
        corrected={demo.corrected}
        metrics={null}
        pronunciation={null}
        modelAnswers={demo.modelAnswers}
      />
      <Button asChild>
        <Link href="/speaking">Tự nói một câu</Link>
      </Button>
    </div>
  );
}
