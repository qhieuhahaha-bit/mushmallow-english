"use client";

import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";

import { GridMark } from "@/components/chinese/grid-mark";
import { isUnitDone, LESSON_TABS, useProgress } from "@/lib/progress";
import { unitHref } from "@/lib/routes";
import type { UnitOutline } from "@/types/content";

export function UnitList({ units }: { units: UnitOutline[] }) {
  const progress = useProgress();
  return (
    <ol className="grid gap-3">
      {units.map((unit) => {
        const saved = progress?.units[unit.id];
        const count = saved?.completedTabs.length ?? 0;
        return (
          <li key={unit.id}>
            <Link
              href={unitHref(unit)}
              className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              <GridMark char={unit.mark} />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">
                  Bài {unit.order}. {unit.title}{" "}
                  <span lang="zh-CN" className="font-normal text-muted-foreground">
                    {unit.titleZh}
                  </span>
                </span>
                <span className="block text-muted-foreground">
                  {unit.wordCount} từ HSK{unit.extraCount > 0 && `, thêm ${unit.extraCount} từ mở rộng`}.{" "}
                  {unit.description}
                </span>
              </span>
              {isUnitDone(saved) ? (
                <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
                  <Check className="size-4" aria-hidden /> Đã xong
                </span>
              ) : count > 0 ? (
                <span className="shrink-0 text-sm text-muted-foreground">
                  {count}/{LESSON_TABS.length} phần
                </span>
              ) : (
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
