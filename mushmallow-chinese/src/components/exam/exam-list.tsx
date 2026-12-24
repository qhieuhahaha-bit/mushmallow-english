"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { GridMark } from "@/components/chinese/grid-mark";
import { examSlug, examTitle, PASS_PERCENT } from "@/lib/exam";
import { useExamRuns } from "@/lib/exam-run";
import { bestExamPercent, useProgress } from "@/lib/progress";
import { cn } from "@/lib/utils";
import type { HskLevel } from "@/types/content";

export interface ExamSummary {
  id: string;
  level: HskLevel;
  mark: string;
  questions: number;
  minutes: number;
}

export function ExamList({ exams }: { exams: ExamSummary[] }) {
  const progress = useProgress();
  const runs = useExamRuns();
  return (
    <ol className="grid gap-3">
      {exams.map((exam) => {
        const best = progress && bestExamPercent(progress, exam.id);
        const running = runs?.[exam.id]?.finishedAt === null;
        return (
          <li key={exam.id}>
            <Link
              href={`/thi-thu/${examSlug(exam)}`}
              className="flex items-center gap-4 rounded-xl border bg-card p-4 transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              <GridMark char={exam.mark} />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">{examTitle(exam)}</span>
                <span className="block text-muted-foreground">
                  {exam.questions} câu, {exam.minutes} phút
                </span>
              </span>
              {running ? (
                <span className="shrink-0 text-sm font-medium text-seal">Đang thi</span>
              ) : best !== null ? (
                <span className={cn("shrink-0 text-sm font-medium", best >= PASS_PERCENT && "text-primary")}>
                  Cao nhất {best}%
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
