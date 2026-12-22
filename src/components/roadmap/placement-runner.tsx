"use client";

import Link from "next/link";
import { useState } from "react";

import { ExerciseRunner } from "@/components/exercise/exercise-runner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { PublicQuestion } from "@/lib/content/repository";
import { byArea, type AreaResult } from "@/lib/learning/roadmap-core";

import { AreaDiagnosis } from "./area-table";

/** The placement test, followed by the diagnosis as soon as it is graded. */
export function PlacementRunner({
  slug,
  questions,
  areas,
  tagOf,
  daysByArea,
}: {
  slug: string;
  questions: PublicQuestion[];
  areas: { tag: string; titleVi: string }[];
  tagOf: Record<string, string>;
  daysByArea: Record<string, { day: number; title: string }[]>;
}) {
  const [results, setResults] = useState<AreaResult[] | null>(null);
  return (
    <ExerciseRunner
      slug={slug}
      questions={questions}
      onGraded={(r) => setResults(r && byArea(areas, r.results, tagOf))}
      resultExtra={
        results && (
          <Card>
            <h2 className="text-xl font-semibold">Phân tích kết quả</h2>
            <AreaDiagnosis results={results} daysByArea={daysByArea} />
            <Button asChild className="w-fit">
              <Link href="/roadmap/1">Bắt đầu ngày 1</Link>
            </Button>
          </Card>
        )
      }
    />
  );
}
