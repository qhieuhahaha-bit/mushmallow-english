import "server-only";

import { IELTS_SKILL_OF_LESSON_KIND } from "./ielts";
import { getBundle } from "./repository";

/** Title and address of an IELTS lesson, or null if it does not exist. */
export function lessonLink(slug: string): { href: string; title: string } | null {
  const l = getBundle().lessons.find((x) => x.slug === slug);
  const skill = l && IELTS_SKILL_OF_LESSON_KIND[l.lessonKind];
  return skill ? { href: `/ielts/${l.level}/${skill}/${l.slug}`, title: l.titleVi } : null;
}
