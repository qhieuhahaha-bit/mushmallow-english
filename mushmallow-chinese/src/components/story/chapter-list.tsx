"use client";

import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";

import { useProgress } from "@/lib/progress";
import { chapterHref } from "@/lib/routes";
import type { StoryOutline } from "@/types/story";

export function ChapterList({ chapters }: { chapters: StoryOutline[] }) {
  const progress = useProgress();
  return (
    <ol className="divide-y rounded-xl border bg-card">
      {chapters.map((chapter) => (
        <li key={chapter.id}>
          <Link
            href={chapterHref(chapter)}
            className="flex items-center gap-4 rounded-xl px-4 py-3 transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/60"
          >
            <span className="w-8 shrink-0 text-right text-xl font-bold text-primary tabular-nums">
              {chapter.number}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{chapter.titleVi}</span>
              <span lang="zh-CN" className="block text-muted-foreground">
                {chapter.title}
              </span>
            </span>
            {progress?.stories.includes(chapter.id) ? (
              <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
                <Check className="size-4" aria-hidden /> Đã đọc
              </span>
            ) : (
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            )}
          </Link>
        </li>
      ))}
    </ol>
  );
}
