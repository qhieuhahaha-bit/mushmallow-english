import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { ChapterList } from "@/components/story/chapter-list";
import { levelName } from "@/data/hsk-levels";
import { STORY_PARTS, STORY_TITLE } from "@/data/stories";

export const metadata: Metadata = { title: "Truyện" };

export default function Page() {
  return (
    <>
      <PageHeader
        title={STORY_TITLE}
        description="Truyện dài kỳ về cô du học sinh Việt Nam và chú mèo hay nằm trên sách. Mỗi chương đi cùng một bài học; ở HSK 7–9 là khoảng mười bài."
      />
      <div className="grid gap-10">
        {STORY_PARTS.map((part, i) => (
          <section key={part.level} aria-labelledby={`part-${part.level}`}>
            <h2 id={`part-${part.level}`} className="text-2xl font-bold tracking-tight">
              Phần {i + 1}: {part.title}
            </h2>
            <p className="mt-1 mb-4 max-w-prose text-muted-foreground">
              {part.summary} Đi cùng {levelName(part.level)}.
            </p>
            <ChapterList chapters={part.chapters} />
          </section>
        ))}
      </div>
    </>
  );
}
