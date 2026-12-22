import "server-only";

import { IELTS_SKILL_OF_LESSON_KIND } from "./ielts";
import { getBundle } from "./repository";
import { roadmapHref } from "./roadmap";

/** URL of the page where an exercise can be done, wherever it lives. */
export function exerciseHref(slug: string): string | null {
  const { exercises, lessons } = getBundle();
  const e = exercises.find((x) => x.slug === slug);
  if (!e) return null;
  const grade = /^g(\d+)$/.exec(e.level)?.[1];
  if (grade) return `/foundation/${grade}/exercises/${slug}`;
  if (e.focus === "reading" || e.focus === "listening") return `/ielts/${e.level}/${e.focus}/${slug}`;
  const lesson = lessons.find((l) => l.slug === e.lessonSlug);
  const skill = lesson && IELTS_SKILL_OF_LESSON_KIND[lesson.lessonKind];
  return skill ? `/ielts/${lesson.level}/${skill}/${lesson.slug}` : roadmapHref(slug);
}
