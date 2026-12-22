import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck, History, MessagesSquare, ScanSearch, type LucideIcon } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { PromptBank } from "@/components/speaking/prompt-bank";
import { TONE_CLASSES } from "@/components/tone";
import { IELTS_LEVELS, type Tone } from "@/lib/navigation";
import { speakingPrompts, toStudioPrompt } from "@/lib/speaking/content";
import { QUESTION_TYPE_LABEL } from "@/lib/speaking/prompt";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Speaking Studio" };

const MODES: { href: string; title: string; text: string; icon: LucideIcon; tone: Tone }[] = [
  { href: "/speaking/mock", title: "Thi thử", text: "Đủ ba phần, có giờ, không gợi ý. Đánh giá chung ở cuối bài.", icon: ClipboardCheck, tone: "blush" },
  { href: "/speaking/examiner", title: "Giám khảo AI", text: "AI nghe bạn trả lời rồi hỏi tiếp theo những gì bạn vừa nói.", icon: MessagesSquare, tone: "lavender" },
  { href: "/speaking/history", title: "Lịch sử nói", text: "Nghe lại, xem nhận xét, band theo thời gian và lỗi lặp lại.", icon: History, tone: "sage" },
  { href: "/speaking/demo", title: "Xem bản demo", text: "Ví dụ soạn sẵn, cho thấy phần phân tích gồm những gì.", icon: ScanSearch, tone: "butter" },
];

export default function Page() {
  const items = speakingPrompts().map((p) => {
    const s = toStudioPrompt(p);
    return {
      slug: s.slug,
      title: s.title,
      part: s.part,
      level: s.level,
      levelTitle: IELTS_LEVELS.find((l) => l.slug === s.level)?.title ?? s.level,
      preview: s.questions[0] ?? s.text,
      types: [...new Set(s.questionTypes)].map((t) => QUESTION_TYPE_LABEL[t]),
    };
  });
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Luyện tập"
        title="Speaking Studio"
        description="Chọn câu hỏi, ghi âm câu trả lời, xem lại văn bản rồi nhận phân tích từng lỗi. Ghi lại bao nhiêu lần tuỳ ý."
      />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {MODES.map((m) => (
          <li key={m.href}>
            <Link
              href={m.href}
              className="flex h-full flex-col gap-3 rounded-xl border bg-card p-5 transition-shadow outline-none hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className={cn("flex size-10 items-center justify-center rounded-lg", TONE_CLASSES[m.tone].soft, TONE_CLASSES[m.tone].ink)}>
                <m.icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-lg font-semibold">{m.title}</span>
                <span className="block text-muted-foreground">{m.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="bank" className="space-y-4">
        <h2 id="bank" className="text-2xl font-semibold">
          Luyện từng câu
        </h2>
        <PromptBank items={items} levels={IELTS_LEVELS.map((l) => ({ slug: l.slug, title: l.title }))} />
      </section>
    </div>
  );
}
