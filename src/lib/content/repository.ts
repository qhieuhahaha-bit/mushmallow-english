import "server-only";

import { join } from "node:path";

import type { Grade } from "@/lib/navigation";

import { loadContentFiles } from "./load";
import type { ExerciseFile, LessonFile, LexicalItem, Question, VocabularyFile } from "./schema";
import { formatProblems, validateContent, type ContentBundle, type Topic } from "./validate";

/**
 * Read access to learning content for pages. The JSON files in content/ are
 * the source of truth (the database holds a copy for search, grading and
 * progress), so pages prerender at build time without a database.
 */
let cached: ContentBundle | null = null;

export function getBundle(): ContentBundle {
  if (cached) return cached;
  const { raw, unreadable } = loadContentFiles(join(process.cwd(), "content"));
  const { bundle, problems } = validateContent(raw);
  if (unreadable.length || problems.length) {
    throw new Error(`Nội dung không hợp lệ:\n${[...unreadable, formatProblems(problems)].join("\n")}`);
  }
  cached = bundle;
  return bundle;
}

export const gradeLevel = (grade: Grade) => `g${grade}` as const;

export type Unit = { number: number; slug: string; titleEn: string; titleVi: string; textbookRef?: string };

export function unitsOf(grade: Grade): Unit[] {
  return getBundle().units.get(gradeLevel(grade)) ?? [];
}

/** Lesson kinds shown in each Foundation section. */
export const SECTION_LESSON_KIND: Record<string, LessonFile["lessonKind"]> = {
  ipa: "ipa",
  grammar: "grammar",
  "stress-rules": "stress_rule",
};

/** Word-list groups shown in each Foundation section. */
export const SECTION_GROUP: Record<string, VocabularyFile["group"]> = {
  vocabulary: "vocabulary",
  collocations: "collocation",
  "phrasal-verbs": "phrasal_verb",
};

export const SECTION_OF_LESSON_KIND = Object.fromEntries(
  Object.entries(SECTION_LESSON_KIND).map(([section, kind]) => [kind, section]),
) as Record<string, string>;
export const SECTION_OF_GROUP: Record<string, string> = {
  vocabulary: "vocabulary",
  collocation: "collocations",
  phrasal_verb: "phrasal-verbs",
  idiom: "vocabulary",
};

const byUnitThenPosition = (a: { resolvedTopic: Topic | null; position: number }, b: typeof a) =>
  (a.resolvedTopic?.unit ?? 0) - (b.resolvedTopic?.unit ?? 0) || a.position - b.position;

export function lessonsFor(grade: Grade, kind?: LessonFile["lessonKind"]) {
  return getBundle()
    .lessons.filter((l) => l.level === gradeLevel(grade) && (!kind || l.lessonKind === kind))
    .sort(byUnitThenPosition);
}

export function lessonBySlug(grade: Grade, slug: string) {
  return lessonsFor(grade).find((l) => l.slug === slug) ?? null;
}

export function wordListsFor(grade: Grade, group: VocabularyFile["group"]) {
  return getBundle().vocabulary.filter((f) => f.level === gradeLevel(grade) && f.group === group);
}

export function wordListForUnit(grade: Grade, group: VocabularyFile["group"], unitSlug: string) {
  return wordListsFor(grade, group).find((f) => f.resolvedTopic?.slug === unitSlug) ?? null;
}

export interface FamilyEntry {
  root: LexicalItem;
  unit: Unit | null;
}

/** Words that have a word family, for the Word Families section. */
export function familiesFor(grade: Grade): FamilyEntry[] {
  const units = unitsOf(grade);
  return wordListsFor(grade, "vocabulary").flatMap((f) =>
    f.items
      .filter((i) => i.family.length > 0)
      .map((root) => ({ root, unit: units.find((u) => u.slug === f.resolvedTopic?.slug) ?? null })),
  );
}

export function exercisesFor(grade: Grade) {
  return getBundle()
    .exercises.filter((e) => e.level === gradeLevel(grade))
    .sort(byUnitThenPosition);
}

export function exerciseBySlug(grade: Grade, slug: string) {
  return exercisesFor(grade).find((e) => e.slug === slug) ?? null;
}

export function exercisesForLesson(slug: string) {
  return getBundle().exercises.filter((e) => e.lessonSlug === slug);
}

/* ------------------------- What the browser may see ------------------------ */

export type PublicQuestion =
  | {
      key: string;
      type: "mcq" | "odd_pronunciation" | "odd_stress" | "error_identification";
      prompt: string;
      options: { id: string; text: string }[];
    }
  | { key: string; type: "gap_fill" | "word_form"; prompt: string; word?: string }
  | { key: string; type: "sentence_transformation"; prompt: string; lead: string }
  | { key: string; type: "sentence_order"; prompt: string; fragments: string[] };

const OPTION_IDS = ["a", "b", "c", "d", "e"];

/** Strips answers and explanations: these stay on the server / in the database. */
export function toPublicQuestion(q: Question): PublicQuestion {
  switch (q.type) {
    case "mcq":
    case "odd_pronunciation":
    case "odd_stress":
    case "error_identification":
      return {
        key: q.key,
        type: q.type,
        prompt: q.prompt,
        options: q.options.map((text, i) => ({ id: OPTION_IDS[i], text })),
      };
    case "gap_fill":
    case "word_form":
      return { key: q.key, type: q.type, prompt: q.prompt, word: q.word };
    case "sentence_transformation":
      return { key: q.key, type: q.type, prompt: q.prompt, lead: q.lead };
    case "sentence_order":
      return {
        key: q.key,
        type: q.type,
        prompt: q.prompt,
        fragments: shuffleStable(
          q.prompt.split(" / ").map((f) => f.trim()),
          q.key,
        ),
      };
  }
}

/** Same order on every build (no hydration mismatch), but not the answer order. */
function shuffleStable<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type ExerciseSummary = Pick<ExerciseFile, "slug" | "title" | "focus" | "instructions"> & { count: number };

/** URL of an exercise from its slug, wherever it lives. */
export function exerciseHref(slug: string): string | null {
  const e = getBundle().exercises.find((x) => x.slug === slug);
  const grade = e && /^g(\d+)$/.exec(e.level)?.[1];
  return grade ? `/foundation/${grade}/exercises/${slug}` : null;
}
