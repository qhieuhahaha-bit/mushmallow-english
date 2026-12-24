import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { VoiceNotice } from "@/components/chinese/speak-button";
import { StoryReader } from "@/components/story/story-reader";
import { getChapter, STORY_OUTLINE, STORY_TITLE } from "@/data/stories";

export const dynamicParams = false;

export function generateStaticParams() {
  return STORY_OUTLINE.map(({ number }) => ({ chapter: String(number) }));
}

export async function generateMetadata({ params }: PageProps<"/truyen/[chapter]">): Promise<Metadata> {
  const { chapter } = await params;
  return { title: STORY_OUTLINE.find(({ number }) => String(number) === chapter)?.titleVi };
}

export default async function Page({ params }: PageProps<"/truyen/[chapter]">) {
  const { chapter: segment } = await params;
  const at = STORY_OUTLINE.findIndex(({ number }) => String(number) === segment);
  const chapter = getChapter(STORY_OUTLINE[at]?.number ?? 0);
  if (!chapter) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/truyen"
        className="mb-4 inline-flex items-center gap-1.5 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60"
      >
        <ArrowLeft className="size-4" aria-hidden /> {STORY_TITLE}
      </Link>
      <h1 className="text-3xl font-bold tracking-tight text-balance">
        Chương {chapter.number}. {chapter.titleVi}{" "}
        <span lang="zh-CN" className="font-normal text-muted-foreground">
          {chapter.title}
        </span>
      </h1>
      <p className="mt-3 max-w-prose text-lg">{chapter.scene}</p>
      <div className="mt-4 empty:hidden">
        <VoiceNotice />
      </div>
      <StoryReader key={chapter.id} chapter={chapter} next={STORY_OUTLINE[at + 1] ?? null} />
    </div>
  );
}
