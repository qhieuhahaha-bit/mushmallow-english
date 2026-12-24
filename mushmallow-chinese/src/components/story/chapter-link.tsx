import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { GridMark } from "@/components/chinese/grid-mark";
import { chapterHref } from "@/lib/routes";
import type { StoryOutline } from "@/types/story";

/** Leads to a chapter of the story from a lesson or the home page. */
export function ChapterLink({ chapter, label }: { chapter: StoryOutline; label?: string }) {
  return (
    <Link
      href={chapterHref(chapter)}
      className="mt-6 flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60"
    >
      <GridMark char="猫" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-muted-foreground">{label ?? "Đọc truyện dùng từ của bài này"}</span>
        <span className="block text-lg font-semibold">
          Chương {chapter.number}. {chapter.titleVi}{" "}
          {/* Hidden while a character is being written from memory: it may be the answer. */}
          <span lang="zh-CN" className="font-normal text-muted-foreground [main:has([data-writing])_&]:invisible">
            {chapter.title}
          </span>
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
