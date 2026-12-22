import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmptyState, PageHeader } from "@/components/layout/page-header";
import { getUnits } from "@/data";
import { HSK_LEVELS, parseLevel } from "@/data/hsk-levels";
import { STAGES } from "@/data/levels";

export const dynamicParams = false;

export function generateStaticParams() {
  return HSK_LEVELS.map((level) => ({ level: String(level) }));
}

export async function generateMetadata({ params }: PageProps<"/hsk/[level]">): Promise<Metadata> {
  return { title: `HSK ${(await params).level}` };
}

export default async function LevelPage({ params }: PageProps<"/hsk/[level]">) {
  const level = parseLevel((await params).level);
  const stage = STAGES.find((s) => s.level === level);
  if (level === null || !stage) notFound();
  const units = getUnits(level);

  return (
    <>
      <PageHeader title={stage.title} description={stage.summary} />
      {units.length === 0 ? (
        <EmptyState title="Chưa có bài học">Các bài học HSK {level} đang được biên soạn.</EmptyState>
      ) : (
        <ol className="grid gap-3">
          {units.map((unit) => (
            <li key={unit.id} className="rounded-xl border bg-card p-4">
              <h2 className="font-semibold">
                Bài {unit.order}. {unit.title}
              </h2>
              <p className="text-muted-foreground">{unit.description}</p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
