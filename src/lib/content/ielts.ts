import "server-only";

import type { IeltsLevel } from "@/lib/navigation";

import { getBundle } from "./repository";
import { programOfLevel, testSkill, type LessonFile } from "./schema";
import type { Topic } from "./validate";

/** How each IELTS skill page finds its content. */
export type IeltsSkillKind =
  | { kind: "lessons"; lessonKind: LessonFile["lessonKind"] }
  | { kind: "topics" }
  | { kind: "practice"; focus: "reading" | "listening" };

export const IELTS_SKILL_CONTENT: Record<string, IeltsSkillKind> = {
  ipa: { kind: "lessons", lessonKind: "ipa" },
  vocabulary: { kind: "topics" },
  grammar: { kind: "lessons", lessonKind: "grammar" },
  listening: { kind: "practice", focus: "listening" },
  reading: { kind: "practice", focus: "reading" },
  writing: { kind: "lessons", lessonKind: "writing_guide" },
  speaking: { kind: "lessons", lessonKind: "speaking_guide" },
};

/** Lessons on how to answer each question type, listed above the practice sets. */
export const STRATEGY_KIND = { reading: "reading_skill", listening: "listening_skill" } as const;

export const IELTS_SKILL_OF_LESSON_KIND: Record<string, string> = Object.fromEntries(
  Object.entries(IELTS_SKILL_CONTENT).flatMap(([skill, c]) =>
    c.kind === "topics" ? [] : [[c.kind === "lessons" ? c.lessonKind : STRATEGY_KIND[c.focus], skill]],
  ),
);

type LevelSlug = IeltsLevel["slug"];

/** Which Writing task or Speaking part a guide is about; null when it covers the whole skill. */
export function guidePart(lesson: { slug: string }): number | null {
  const n = /(?:task|part)-(\d)/.exec(lesson.slug)?.[1];
  return n ? Number(n) : null;
}

export function ieltsLessons(level: LevelSlug, kind: LessonFile["lessonKind"]) {
  return getBundle()
    .lessons.filter((l) => l.level === level && l.lessonKind === kind)
    .sort(
      (a, b) =>
        (guidePart(a) ?? 0) - (guidePart(b) ?? 0) ||
        (a.resolvedTopic?.position ?? 0) - (b.resolvedTopic?.position ?? 0) ||
        a.position - b.position,
    );
}

export interface IeltsTopic {
  topic: Topic;
  /** Word lists of this topic, vocabulary first, then collocations, phrasal verbs, idioms. */
  lists: ReturnType<typeof getBundle>["vocabulary"];
  count: number;
}

const GROUP_ORDER = ["vocabulary", "collocation", "phrasal_verb", "idiom"];

export function ieltsTopics(level: LevelSlug): IeltsTopic[] {
  const byTopic = new Map<string, IeltsTopic>();
  for (const f of getBundle().vocabulary) {
    if (f.level !== level || !f.resolvedTopic) continue;
    const t = byTopic.get(f.resolvedTopic.slug) ?? { topic: f.resolvedTopic, lists: [], count: 0 };
    t.lists.push(f);
    t.count += f.items.length;
    byTopic.set(f.resolvedTopic.slug, t);
  }
  return [...byTopic.values()]
    .map((t) => ({ ...t, lists: t.lists.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group)) }))
    .sort((a, b) => a.topic.position - b.topic.position || a.topic.titleEn.localeCompare(b.topic.titleEn));
}

type Focus = "reading" | "listening";
type Exercise = ReturnType<typeof getBundle>["exercises"][number];

/** Section (listening) or passage (reading) number of a practice set. */
export function partNumber(e: Exercise): number | null {
  return e.listening?.section ?? e.part ?? null;
}

function testPartSlugs(): Set<string> {
  return new Set(getBundle().tests.flatMap((t) => t.parts));
}

/** Single-part practice sets of a level (parts of full tests are left out). */
export function ieltsPractice(level: LevelSlug, focus: Focus) {
  const inTests = testPartSlugs();
  return getBundle()
    .exercises.filter((e) => e.level === level && e.focus === focus && !inTests.has(e.slug))
    .sort((a, b) => (partNumber(a) ?? 9) - (partNumber(b) ?? 9) || a.position - b.position);
}

/** Full tests of a level for one skill, with their parts in order. */
export function ieltsTests(level: LevelSlug, skill: Focus) {
  const { tests, exercises } = getBundle();
  return tests
    .filter((t) => t.level === level && testSkill(t.testType) === skill)
    .sort((a, b) => a.position - b.position)
    .map((t) => ({ ...t, partFiles: t.parts.map((slug) => exercises.find((e) => e.slug === slug)!) }));
}
export type IeltsTest = ReturnType<typeof ieltsTests>[number];

/**
 * Practice for a strategy lesson. The lesson's tags name question types
 * ("matching_headings") or Listening parts ("section:3"). Types that no single
 * set covers are practised in the full tests instead.
 */
export function strategyPractice(lesson: LessonFile, limit = 4): { slug: string; title: string }[] {
  const focus = (["reading", "listening"] as const).find((f) => STRATEGY_KIND[f] === lesson.lessonKind);
  if (!focus || programOfLevel(lesson.level) !== "ielts") return [];
  const level = lesson.level as LevelSlug;
  const tags = new Set(lesson.tags);
  const fits = (e: Exercise) => tags.has(`section:${partNumber(e)}`) || e.questions.some((q) => tags.has(q.type));
  const sets = ieltsPractice(level, focus).filter(fits);
  return (sets.length ? sets : ieltsTests(level, focus).filter((t) => t.partFiles.some(fits)))
    .slice(0, limit)
    .map(({ slug, title }) => ({ slug, title }));
}

/** Quizzes at the end of an IELTS lesson. */
export function ieltsLessonQuizzes(slug: string) {
  return getBundle().exercises.filter((e) => e.lessonSlug === slug);
}

/** Number of items a skill page lists, for the level overview. */
export function ieltsSkillCount(level: LevelSlug, skill: string): number {
  const c = IELTS_SKILL_CONTENT[skill];
  if (!c) return 0;
  if (c.kind === "lessons") return ieltsLessons(level, c.lessonKind).length;
  if (c.kind === "topics") return ieltsTopics(level).length;
  return ieltsLessons(level, STRATEGY_KIND[c.focus]).length + ieltsPractice(level, c.focus).length + ieltsTests(level, c.focus).length;
}
