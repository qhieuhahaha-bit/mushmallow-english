import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { VoiceNotice } from "@/components/chinese/speak-button";
import { Lesson } from "@/components/lesson/lesson";
import { ChapterLink } from "@/components/story/chapter-link";
import { getUnits } from "@/data";
import { levelName, parseLevel } from "@/data/hsk-levels";
import { UNIT_OUTLINE } from "@/data/outline";
import { STORY_OUTLINE } from "@/data/stories";
import { getUnitNotes } from "@/data/word-notes";

export const dynamicParams = false;

export function generateStaticParams() {
  return UNIT_OUTLINE.map((unit) => ({ level: String(unit.level), unit: String(unit.order) }));
}

async function findUnit(params: PageProps<"/hsk/[level]/[unit]">["params"]) {
  const { level: segment, unit: order } = await params;
  const level = parseLevel(segment);
  return level === null ? undefined : getUnits(level).find((unit) => String(unit.order) === order);
}

export async function generateMetadata({ params }: PageProps<"/hsk/[level]/[unit]">): Promise<Metadata> {
  const unit = await findUnit(params);
  return { title: unit && `${unit.title}, ${levelName(unit.level)}` };
}

export default async function UnitPage({ params }: PageProps<"/hsk/[level]/[unit]">) {
  const unit = await findUnit(params);
  if (!unit) notFound();
  const chapter = STORY_OUTLINE.find(({ lesson }) => lesson.level === unit.level && lesson.order === unit.order);
  const next = UNIT_OUTLINE[UNIT_OUTLINE.findIndex((u) => u.id === unit.id) + 1] ?? null;

  return (
    <>
      <Link
        href={`/hsk/${unit.level}`}
        className="mb-3 inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> {levelName(unit.level)}
      </Link>
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-balance">
        Bài {unit.order}. {unit.title}{" "}
        {/* Hidden while a character is being written from memory: it may be the answer. */}
        <span lang="zh-CN" className="font-medium text-muted-foreground [main:has([data-writing])_&]:invisible">
          {unit.titleZh}
        </span>
      </h1>
      <div className="mb-6 empty:hidden">
        <VoiceNotice />
      </div>
      <Lesson key={unit.id} unit={unit} notes={getUnitNotes(unit)} next={next} />
      {chapter && (
        <ChapterLink
          chapter={chapter}
          label={unit.level === 7 ? "Đọc truyện dùng từ của các bài vừa học" : "Đọc truyện dùng từ của bài này"}
        />
      )}
    </>
  );
}
