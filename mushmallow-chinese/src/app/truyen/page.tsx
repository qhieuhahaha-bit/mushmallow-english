import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { ChapterList } from "@/components/story/chapter-list";
import { STORY_OUTLINE, STORY_TITLE } from "@/data/stories";

export const metadata: Metadata = { title: "Truyện" };

export default function Page() {
  return (
    <>
      <PageHeader
        title={STORY_TITLE}
        description="Linh sang Bắc Kinh du học và gặp Nấm, chú mèo nằm trên một quyển sách không rõ của ai. Mỗi chương đi cùng một bài HSK 1."
      />
      <ChapterList chapters={STORY_OUTLINE} />
    </>
  );
}
