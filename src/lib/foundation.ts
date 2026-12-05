import { FOUNDATION_SECTIONS, isGrade, type Grade, type SectionDef } from "@/lib/navigation";

export function parseGrade(raw: string): Grade | null {
  const grade = Number(raw);
  return /^\d+$/.test(raw) && isGrade(grade) ? grade : null;
}

export function findSection(slug: string): SectionDef | null {
  return FOUNDATION_SECTIONS.find((s) => s.slug === slug) ?? null;
}

export type SectionKind = "lessons" | "words" | "families" | "exercises" | "later";

export function sectionKind(slug: string): SectionKind {
  if (slug === "ipa" || slug === "grammar" || slug === "stress-rules") return "lessons";
  if (slug === "vocabulary" || slug === "collocations" || slug === "phrasal-verbs") return "words";
  if (slug === "word-families") return "families";
  if (slug === "exercises") return "exercises";
  return "later";
}

/** The phase that builds the sections not done in Phase 3. */
export const LATER_PHASE: Record<string, number> = { tests: 5, games: 6 };

export const FOCUS_LABEL: Record<string, string> = {
  grammar: "Ngữ pháp",
  vocabulary: "Từ vựng",
  pronunciation: "Phát âm",
  stress: "Trọng âm",
  word_form: "Từ loại",
  mixed: "Tổng hợp",
};
