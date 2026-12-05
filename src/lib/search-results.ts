import { wordAnchor } from "./anchors";

/**
 * Turns rows from the database search (search_all) into links. Kept pure so
 * it can be unit-tested without a database.
 */
export interface SearchRow {
  kind: string;
  category: string | null;
  slug: string | null;
  title: string;
  subtitle: string | null;
  level_code: string | null;
  topic_slug: string | null;
}

export interface SearchHit {
  id: string;
  kind: "word" | "lesson" | "topic" | "prompt";
  title: string;
  subtitle: string | null;
  /** Short label such as "Lớp 6 · Từ vựng". */
  hint: string;
  href: string;
}

const WORD_SECTION: Record<string, string> = {
  word: "vocabulary",
  idiom: "vocabulary",
  collocation: "collocations",
  phrasal_verb: "phrasal-verbs",
};
const LESSON_SECTION: Record<string, string> = { grammar: "grammar", ipa: "ipa", stress_rule: "stress-rules" };
const SECTION_LABEL: Record<string, string> = {
  vocabulary: "Từ vựng",
  collocations: "Collocation",
  "phrasal-verbs": "Cụm động từ",
  grammar: "Ngữ pháp",
  ipa: "Phát âm IPA",
  "stress-rules": "Trọng âm",
};

function levelPlace(code: string | null): { base: string; label: string } | null {
  if (!code) return null;
  const grade = /^g(\d+)$/.exec(code)?.[1];
  if (grade) return { base: `/foundation/${grade}`, label: `Lớp ${grade}` };
  return { base: `/ielts/${code}`, label: `IELTS ${code}` };
}

/**
 * @param hasWordList whether a word-list page exists for (grade base, section, unit slug);
 *   topics without one link to the grade page instead of a 404.
 */
export function toSearchHit(
  row: SearchRow,
  hasWordList: (base: string, section: string, topic: string) => boolean,
): SearchHit | null {
  const place = levelPlace(row.level_code);
  const id = `${row.kind}:${row.slug ?? row.title}:${row.level_code ?? ""}`;
  if (row.kind === "lexical_item") {
    const section = WORD_SECTION[row.category ?? "word"] ?? "vocabulary";
    if (!place || !row.topic_slug) return null;
    const href =
      place.base.startsWith("/foundation") && hasWordList(place.base, section, row.topic_slug)
        ? `${place.base}/${section}/${row.topic_slug}#${wordAnchor(row.title)}`
        : place.base;
    return {
      id,
      kind: "word",
      title: row.title,
      subtitle: row.subtitle,
      hint: `${place.label} · ${SECTION_LABEL[section]}`,
      href,
    };
  }
  if (row.kind === "lesson") {
    const section = LESSON_SECTION[row.category ?? ""];
    if (!place || !row.slug) return null;
    const href = section && place.base.startsWith("/foundation") ? `${place.base}/${section}/${row.slug}` : place.base;
    return {
      id,
      kind: "lesson",
      title: row.title,
      subtitle: row.subtitle,
      hint: `${place.label} · ${SECTION_LABEL[section] ?? "Bài học"}`,
      href,
    };
  }
  if (row.kind === "topic") {
    if (!place || !row.slug) return null;
    const href = hasWordList(place.base, "vocabulary", row.slug) ? `${place.base}/vocabulary/${row.slug}` : place.base;
    return { id, kind: "topic", title: row.title, subtitle: row.subtitle, hint: `${place.label} · Chủ đề`, href };
  }
  if (row.kind === "prompt") {
    return { id, kind: "prompt", title: row.title, subtitle: row.subtitle, hint: "IELTS · Đề bài", href: "/ielts" };
  }
  return null;
}
