"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Check, Headphones, Mic, PenLine } from "lucide-react";

import { useIsClient } from "@/components/exam/use-exam";
import { overallOf, rememberedBand, skillBands, type Bands, type MockSlugs } from "@/lib/learning/mock-score";

const fmt = (b: number) => b.toLocaleString("vi-VN", { minimumFractionDigits: 1 });

/**
 * The four papers of a full mock in exam order, each with the learner's latest
 * band, and the overall band once all four are there. Signed-in learners see
 * the bands of their account; guests see those kept in this browser.
 */
export function MockBoard({ slug, mock, saved }: { slug: string; mock: MockSlugs; saved: Bands | null }) {
  const client = useIsClient();
  const all = [mock.listening, mock.reading, ...mock.writing, ...mock.speaking];
  const bands: Bands =
    saved ??
    (client ? Object.fromEntries(all.flatMap((s) => (rememberedBand(s) === undefined ? [] : [[s, rememberedBand(s)!]]))) : {});
  const skills = skillBands(mock, bands);
  const overall = overallOf(skills);
  const partsDone = (slugs: readonly string[]) => slugs.filter((s) => s in bands).length;

  const steps = [
    { key: "listening", icon: Headphones, title: "Listening", note: "4 part · 40 câu · 40 phút", href: `/tests/${mock.listening}`, band: skills.listening, partial: "" },
    { key: "reading", icon: BookOpen, title: "Reading", note: "3 passage · 40 câu · 60 phút", href: `/tests/${mock.reading}`, band: skills.reading, partial: "" },
    { key: "writing", icon: PenLine, title: "Writing", note: "Task 1 và Task 2 · 60 phút", href: `/tests/mock/${slug}/writing`, band: skills.writing, partial: partsDone(mock.writing) ? `Đã chấm ${partsDone(mock.writing)}/2 task` : "" },
    { key: "speaking", icon: Mic, title: "Speaking", note: "Part 1, 2, 3 · 11–14 phút", href: `/tests/mock/${slug}/speaking`, band: skills.speaking, partial: partsDone(mock.speaking) ? `Đã chấm ${partsDone(mock.speaking)}/3 part` : "" },
  ];
  const done = steps.filter((s) => s.band !== null).length;

  return (
    <div className="space-y-6">
      <section aria-label="Kết quả của đề" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-5">
        <div>
          <p className="text-sm text-muted-foreground">Band tổng (ước lượng)</p>
          <p className="text-3xl font-semibold tabular-nums">{overall === null ? "Chưa có" : fmt(overall)}</p>
        </div>
        <p className="max-w-md text-sm text-muted-foreground">
          {overall === null
            ? `Đã có điểm ${done}/4 kỹ năng. Đủ cả bốn thì band tổng hiện ở đây.`
            : "Trung bình bốn kỹ năng, làm tròn đến 0,5 như IELTS. Lấy điểm lần làm gần nhất của từng phần."}
        </p>
      </section>
      <ol className="grid gap-3 md:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.key}>
            <Link
              href={s.href}
              className="group flex h-full items-start gap-3 rounded-xl border bg-card p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-soft text-sky-ink">
                {s.band === null ? <s.icon className="size-4" aria-hidden /> : <Check className="size-4" aria-hidden />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">
                  {i + 1}. {s.title}
                </span>
                <span className="block text-sm text-muted-foreground">{s.note}</span>
                <span className="mt-1 block text-sm font-medium tabular-nums">
                  {s.band === null ? s.partial || "Chưa làm" : `Band ${fmt(s.band)}`}
                </span>
              </span>
              <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
