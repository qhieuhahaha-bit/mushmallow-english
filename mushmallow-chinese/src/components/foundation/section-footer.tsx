"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FOUNDATION_SECTIONS, sectionHref } from "@/data/foundation/sections";
import { rememberPath, setSectionDone, useProgress } from "@/lib/progress";
import type { FoundationSectionId } from "@/types/content";

/** Finish the section and move on. Also remembers it as the place to continue from. */
export function SectionFooter({ id }: { id: FoundationSectionId }) {
  const progress = useProgress();
  const done = progress?.foundation.includes(id) ?? false;
  const next = FOUNDATION_SECTIONS[FOUNDATION_SECTIONS.findIndex((s) => s.id === id) + 1];

  useEffect(() => rememberPath(sectionHref(id)), [id]);

  return (
    <footer className="mt-12 flex flex-wrap items-center gap-3 border-t pt-6">
      <Button
        size="lg"
        variant={done ? "secondary" : "default"}
        aria-pressed={done}
        disabled={progress === null}
        onClick={() => setSectionDone(id, !done)}
      >
        <Check /> {done ? "Đã học xong" : "Đánh dấu đã học xong"}
      </Button>
      <Button asChild size="lg" variant={done ? "default" : "outline"}>
        <Link href={next ? sectionHref(next.id) : "/hsk/1"}>
          {next ? next.title : "Sang HSK 1"} <ArrowRight />
        </Link>
      </Button>
    </footer>
  );
}
