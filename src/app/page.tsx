import Link from "next/link";
import { ArrowRight, ChartLine, GraduationCap, Mic, Repeat2, Route, Waypoints } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isAuthConfigured } from "@/lib/supabase/config";

const FEATURES = [
  {
    icon: Route,
    title: "Lộ trình 90 ngày",
    text: "Mỗi ngày một buổi học theo từng bước: ôn từ, ngữ pháp, từ vựng, bài tập và luyện nói.",
    tone: "bg-butter-soft text-butter-ink",
  },
  {
    icon: Mic,
    title: "Speaking Studio",
    text: "Ghi âm, nghe lại, xem văn bản lời nói và thi thử Part 1, 2, 3 có giờ.",
    tone: "bg-blush-soft text-blush-ink",
  },
  {
    icon: Waypoints,
    title: "Thư viện collocation",
    text: "Cụm từ xếp theo mẫu ghép, có nghĩa, ví dụ song ngữ và nút lưu vào sổ tay.",
    tone: "bg-lavender-soft text-lavender-ink",
  },
  {
    icon: Repeat2,
    title: "Trung tâm ôn tập",
    text: "Từ đã lưu và lỗi hay mắc quay lại đúng ngày cần ôn.",
    tone: "bg-sage-soft text-sage-ink",
  },
  {
    icon: GraduationCap,
    title: "IELTS Academy",
    text: "Bài học Listening, Reading, Writing, Speaking theo 4 cấp độ và đề mô phỏng.",
    tone: "bg-sky-soft text-sky-ink",
  },
  {
    icon: ChartLine,
    title: "Theo dõi tiến độ",
    text: "Biểu đồ thời gian học, tỉ lệ đúng và lịch học, chỉ dùng số liệu thật của bạn.",
    tone: "bg-peach-soft text-peach-ink",
  },
];

export default function HomePage() {
  const accounts = isAuthConfigured();
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {accounts && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/login">Đăng nhập</Link>
            </Button>
          )}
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
            <h1 className="sr-only">Mushmallow IELTS</h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              Lộ trình 90 ngày cho người đang ở khoảng band 5.0 và hướng tới 7.0+: mỗi ngày biết rõ học gì, nói gì và ôn
              gì.
            </p>
            <div className="flex flex-wrap gap-3">
              {accounts && (
                <Button size="lg" asChild>
                  <Link href="/signup">
                    Bắt đầu miễn phí <ArrowRight aria-hidden />
                  </Link>
                </Button>
              )}
              <Button size="lg" variant={accounts ? "outline" : "default"} asChild>
                <Link href="/roadmap">{accounts ? "Học thử không cần tài khoản" : "Xem lộ trình 90 ngày"}</Link>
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
            Mushmallow IELTS có gì?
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
        </section>
      </main>
    </div>
  );
}
