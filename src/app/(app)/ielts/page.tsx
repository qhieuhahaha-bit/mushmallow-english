import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { TONE_CLASSES } from "@/components/tone";
import { Badge } from "@/components/ui/badge";
import { IELTS_LEVELS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "IELTS Academy" };

export default function IeltsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="IELTS Academy"
        title="Luyện thi IELTS theo 4 cấp độ"
        description="Mỗi cấp gồm Vocabulary, Grammar, Listening, Reading, Writing, Speaking. Phần phát âm IPA có ở Beginner, Intermediate và Advanced."
      />
      <ol className="grid gap-4 md:grid-cols-2">
        {IELTS_LEVELS.map((level, i) => {
          const tone = TONE_CLASSES[level.tone];
          return (
            <li key={level.slug}>
              <Link
                href={`/ielts/${level.slug}`}
                className={cn(
                  "group flex h-full flex-col gap-4 rounded-xl border bg-card p-5 transition-shadow hover:shadow-md",
                  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      "flex size-11 items-center justify-center rounded-full font-serif text-lg font-semibold",
                      tone.fill,
                      "text-[#2f2a26]",
                    )}
                  >
                    {i + 1}
                  </span>
                  <Badge variant={level.tone}>Band {level.bandRange}</Badge>
                </div>
                <div className="space-y-1.5">
                  <p className="font-serif text-2xl font-semibold">{level.title}</p>
                  <p className="leading-relaxed text-muted-foreground">{level.goal}</p>
                </div>
                <span className="mt-auto flex items-center gap-1 text-sm font-medium">
                  Xem cấp độ{" "}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
