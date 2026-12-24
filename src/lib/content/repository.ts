import "server-only";

import { join } from "node:path";

import type { Grade } from "@/lib/navigation";

import { loadContentFiles } from "./load";
import {
  OPTION_IDS,
  type ExerciseFile,
  type LessonFile,
  type LexicalItem,
  type MapFigure,
  type Question,
  type VocabularyFile,
} from "./schema";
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

type ChoiceType =
  | "mcq"
  | "odd_pronunciation"
  | "odd_stress"
  | "error_identification"
  | "tfng"
  | "ynng"
  | "matching_headings"
  | "matching_info"
  | "matching_features"
  | "multi_select";
type GapType =
  "gap_fill" | "word_form" | "sentence_completion" | "summary_completion" | "short_answer" | "form_completion";

export type PublicQuestion = { key: string; prompt: string; group?: string } & (
  | { type: ChoiceType; options: { id: string; text: string }[] }
  | { type: "map_labelling"; options: { id: string; text: string }[]; map: MapFigure }
  | { type: GapType; word?: string; wordLimit?: string }
  | { type: "sentence_transformation"; lead: string }
  | { type: "sentence_order"; fragments: string[] }
);

const choices = (texts: string[]) => texts.map((text, i) => ({ id: OPTION_IDS[i], text }));

/** Strips answers, explanations and evidence: these stay on the server / in the database. */
export function toPublicQuestion(q: Question, map?: MapFigure): PublicQuestion {
  const base = { key: q.key, prompt: q.prompt, ...(q.group ? { group: q.group } : {}) };
  switch (q.type) {
    case "mcq":
    case "odd_pronunciation":
    case "odd_stress":
    case "error_identification":
    case "matching_headings":
    case "matching_info":
    case "matching_features":
    case "multi_select":
      return { ...base, type: q.type, options: choices(q.options) };
    case "map_labelling":
      if (!map) throw new Error(`Câu ${q.key} cần có bản đồ`);
      return { ...base, type: q.type, options: choices(map.markers.map((m) => m.letter)), map };
    case "tfng":
      return { ...base, type: q.type, options: choices(["TRUE", "FALSE", "NOT GIVEN"]) };
    case "ynng":
      return { ...base, type: q.type, options: choices(["YES", "NO", "NOT GIVEN"]) };
    case "gap_fill":
    case "word_form":
    case "sentence_completion":
    case "summary_completion":
    case "short_answer":
    case "form_completion":
      return { ...base, type: q.type, word: q.word, wordLimit: q.wordLimit };
    case "sentence_transformation":
      return { ...base, type: q.type, lead: q.lead };
    case "sentence_order":
      return {
        ...base,
        type: q.type,
        fragments: shuffleStable(
          q.prompt.split(" / ").map((f) => f.trim()),
          q.key,
        ),
      };
  }
}

/** The questions of an exercise as the browser may see them. */
export const publicQuestions = (e: Pick<ExerciseFile, "questions" | "map">): PublicQuestion[] =>
  e.questions.map((q) => toPublicQuestion(q, e.map));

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
