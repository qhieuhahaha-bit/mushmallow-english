import { ChapterLink } from "@/components/story/chapter-link";
import type { ProgressState } from "@/types/progress";
import type { StoryOutline } from "@/types/story";

/** The next chapter to read, or the first one again once all are read. */
export function StoryCard({ progress, chapters }: { progress: ProgressState | null; chapters: StoryOutline[] }) {
  const read = progress?.stories ?? [];
  const next = chapters.find(({ id }) => !read.includes(id));
  const chapter = next ?? chapters[0];
  if (!chapter) return null;
  return (
    <div className="[&>a]:mt-0">
      <ChapterLink
        chapter={chapter}
        label={
          next ? `Truyện dài kỳ, đã đọc ${read.length}/${chapters.length} chương` : "Đã đọc hết truyện, đọc lại từ đầu"
        }
      />
    </div>
  );
}
