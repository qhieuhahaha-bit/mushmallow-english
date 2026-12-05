import Link from "next/link";
import { ArrowRight, BookOpenText, ClipboardCheck, Gamepad2, GraduationCap, Mic, PenLine } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const FEATURES = [
  {
    icon: BookOpenText,
    title: "English Foundation",
    text: "Lớp 6 đến lớp 12 theo chương trình GDPT 2018: IPA, ngữ pháp, từ vựng, collocation, phrasal verb, họ từ, trọng âm.",
    tone: "bg-sage-soft text-sage-ink",
  },
  {
    icon: GraduationCap,
    title: "IELTS Academy",
    text: "4 cấp độ Beginner, Intermediate, Upper-Intermediate, Advanced với đủ Listening, Reading, Writing, Speaking.",
    tone: "bg-sky-soft text-sky-ink",
  },
  {
    icon: ClipboardCheck,
    title: "Test Center",
    text: "Đề giữa kì, cuối kì, đề tổng quát và đề IELTS mô phỏng, chấm điểm và giải thích từng câu.",
    tone: "bg-blush-soft text-blush-ink",
  },
  {
    icon: Gamepad2,
    title: "Trò chơi ôn tập",
    text: "Flashcard, ghép từ, điền từ, xếp câu… có điểm thưởng và chuỗi ngày học.",
    tone: "bg-lavender-soft text-lavender-ink",
  },
  {
    icon: PenLine,
    title: "AI chữa Writing",
    text: "Chỉ ra lỗi thật, phân biệt với gợi ý văn phong, đề xuất từ vựng và cấu trúc tốt hơn.",
    tone: "bg-butter-soft text-butter-ink",
  },
  {
    icon: Mic,
    title: "Luyện Speaking",
    text: "Ghi âm, chuyển giọng nói thành văn bản và nhận xét theo tiêu chí IELTS.",
    tone: "bg-sage-soft text-sage-ink",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="outline" size="sm" asChild>
            <Link href="/login">Đăng nhập</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-10 py-10 md:grid-cols-[1.2fr_1fr] md:py-16">
          <div className="space-y-6">
            <p
              lang="en"
              className="inline-flex rounded-full bg-butter-soft px-3 py-1 text-sm font-medium text-butter-ink"
            >
              Smooth and Sweet
            </p>
            <h1 className="sr-only">Mushmallow English</h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              Mushmallow English là nền tảng học tiếng Anh phổ thông và luyện thi IELTS với nội dung có hệ thống, ví dụ
              song ngữ, bài tập có giải thích và lộ trình rõ ràng.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link href="/signup">
                  Bắt đầu miễn phí <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/foundation">Học thử không cần tài khoản</Link>
              </Button>
            </div>
          </div>
          <div className="relative mx-auto grid w-full max-w-sm gap-3 rounded-2xl border bg-card p-5 shadow-[0_1px_2px_rgba(60,40,20,0.05)]">
            <div className="flex items-center justify-between">
              <span className="font-serif text-lg font-semibold">environment</span>
              <span className="rounded-full bg-lavender-soft px-2 py-0.5 text-xs font-medium text-lavender-ink">
                noun
              </span>
            </div>
            <p className="ipa text-lg text-muted-foreground">/ɪnˈvaɪrənmənt/</p>
            <p className="font-medium">môi trường</p>
            <div className="rounded-lg bg-sage-soft px-3 py-2 text-sm">
              <p lang="en" className="font-medium">
                Plastic waste is harming the environment.
              </p>
              <p className="text-muted-foreground">Rác thải nhựa đang gây hại cho môi trường.</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["environmental", "environmentally", "environmentalist"].map((w) => (
                <span
                  key={w}
                  lang="en"
                  className="rounded-full bg-butter-soft px-2.5 py-0.5 text-xs font-medium text-butter-ink"
                >
                  {w}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="features" className="space-y-6">
          <h2 id="features" className="text-2xl font-semibold">
            Mushmallow English có gì?
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text, tone }) => (
              <Card key={title} className="gap-3">
                <span className={`flex size-10 items-center justify-center rounded-lg ${tone}`}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
              </Card>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Phiên bản đang phát triển (Phase 1: giao diện và hệ thống thiết kế). Các tính năng trên sẽ lần lượt được
            hoàn thiện theo kế hoạch.
          </p>
        </section>
      </main>
    </div>
  );
}
