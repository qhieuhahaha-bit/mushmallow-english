import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { GridMark } from "@/components/chinese/grid-mark";
import type { Stage } from "@/types/content";

/** The learning path, in order, as a connected column of stages. */
export function StageList({ stages }: { stages: Stage[] }) {
  return (
    <ol className="relative">
      {stages.map((stage) => (
        <li key={stage.id} className="group relative pb-3 last:pb-0">
          <span aria-hidden className="absolute top-10 bottom-0 left-[2.75rem] w-px bg-border group-last:hidden" />
          <Link
            href={stage.href}
            className="relative flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:outline-none"
          >
            <GridMark char={stage.mark} />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-3">
                <span className="text-lg font-semibold">{stage.title}</span>
                {stage.newWords !== null && (
                  <span className="text-sm text-muted-foreground">{stage.newWords.toLocaleString("vi-VN")} từ mới</span>
                )}
              </span>
              <span className="block text-muted-foreground">{stage.summary}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ol>
  );
}
