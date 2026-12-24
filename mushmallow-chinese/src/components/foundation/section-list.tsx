"use client";

import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";

import { GridMark } from "@/components/chinese/grid-mark";
import { FOUNDATION_SECTIONS, sectionHref } from "@/data/foundation/sections";
import { useProgress } from "@/lib/progress";

export function SectionList() {
  const progress = useProgress();
  return (
    <ol className="grid gap-3">
      {FOUNDATION_SECTIONS.map((section) => (
        <li key={section.id}>
          <Link
            href={sectionHref(section.id)}
            className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60"
          >
            <GridMark char={section.mark} />
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-semibold">{section.title}</span>
              <span className="block text-muted-foreground">{section.summary}</span>
            </span>
            {progress?.foundation.includes(section.id) ? (
              <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
                <Check className="size-4" aria-hidden /> Đã học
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
