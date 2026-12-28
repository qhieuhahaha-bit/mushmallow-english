import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { UnitList } from "@/components/lesson/unit-list";
import { HSK_LEVELS, levelName, parseLevel } from "@/data/hsk-levels";
import { STAGES } from "@/data/levels";
import { UNIT_OUTLINE } from "@/data/outline";

export const dynamicParams = false;

export function generateStaticParams() {
  return HSK_LEVELS.map((level) => ({ level: String(level) }));
}

export async function generateMetadata({ params }: PageProps<"/hsk/[level]">): Promise<Metadata> {
  const level = parseLevel((await params).level);
  return { title: level === null ? undefined : levelName(level) };
}

export default async function LevelPage({ params }: PageProps<"/hsk/[level]">) {
  const level = parseLevel((await params).level);
  const stage = STAGES.find((s) => s.level === level);
  if (level === null || !stage) notFound();
  const units = UNIT_OUTLINE.filter((unit) => unit.level === level);
  const words = units.reduce((sum, unit) => sum + unit.wordCount, 0);

  const extra = units.reduce((sum, unit) => sum + unit.extraCount, 0);

  return (
    <>
      <PageHeader
        title={stage.title}
        description={`${stage.summary} Hiện có ${words.toLocaleString("vi-VN")}/${stage.newWords?.toLocaleString("vi-VN")} từ của cấp này${extra > 0 ? `, thêm ${extra.toLocaleString("vi-VN")} từ mở rộng ngoài đề cương` : ""}.`}
      />
      <UnitList units={units} />
    </>
  );
}
