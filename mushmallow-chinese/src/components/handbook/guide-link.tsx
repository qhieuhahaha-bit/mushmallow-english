import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { GridMark } from "@/components/chinese/grid-mark";
import type { HandbookOutline } from "@/types/handbook";

export function GuideLink({
  guide,
  href,
}: {
  guide: Pick<HandbookOutline, "title" | "mark" | "summary">;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="flex h-full items-center gap-4 rounded-xl border bg-card p-4 transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60"
    >
      <GridMark char={guide.mark} />
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-semibold">{guide.title}</span>
        <span className="block text-muted-foreground">{guide.summary}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
