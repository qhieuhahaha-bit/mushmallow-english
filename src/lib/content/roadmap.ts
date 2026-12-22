import "server-only";

import { getBundle } from "./repository";
import type { Block, LexicalItem, RoadmapDay } from "./schema";

/** The 90-day IELTS programme, from content/roadmap/. */
export function getRoadmap() {
  const map = getBundle().roadmap;
  if (!map) throw new Error("Thiếu nội dung lộ trình 90 ngày trong content/roadmap/");
  return map;
}

export type PlacedDay = RoadmapDay & { week: number; phase: number };

export function roadmapDays(): PlacedDay[] {
  const map = getRoadmap();
  return map.weeks.flatMap((w) => {
    const phase = map.phases.find((p) => p.weeks.includes(w.week))!.phase;
    return w.days.map((d) => ({ ...d, week: w.week, phase }));
  });
}

export function findDay(day: number): PlacedDay | null {
  return roadmapDays().find((d) => d.day === day) ?? null;
}

/** New items of a day: words, and collocations together with phrasal verbs. */
export function dayItems(day: RoadmapDay): { words: LexicalItem[]; collocations: LexicalItem[] } {
  const v = day.vocab;
  if (!v) return { words: [], collocations: [] };
  const lists = getBundle().vocabulary.filter((f) => f.level === v.level && f.resolvedTopic?.slug === v.topic);
  const pick = (group: string, names: string[]) => {
    const items = lists.filter((f) => f.group === group).flatMap((f) => f.items);
    return names.flatMap((n) => items.find((i) => i.headword === n) ?? []);
  };
  return {
    words: pick("vocabulary", v.words),
    collocations: [...pick("collocation", v.collocations), ...pick("phrasal_verb", v.phrasalVerbs)],
  };
}

/** Everything taught in some weeks, for revision days. */
export function weekItems(weeks: number[]) {
  const days = roadmapDays().filter((d) => weeks.includes(d.week));
  const all = days.map(dayItems);
  return { words: all.flatMap((x) => x.words), collocations: all.flatMap((x) => x.collocations) };
}

export type MistakeBlock = Extract<Block, { type: "mistake" }>;

/** Common mistakes from the lessons of some weeks. */
export function weekMistakes(weeks: number[]): { lesson: string; href: string; mistakes: MistakeBlock[] }[] {
  const seen = new Set<string>();
  return roadmapDays()
    .filter((d) => weeks.includes(d.week) && d.type === "learn" && d.lesson)
    .flatMap((d) => {
      if (seen.has(d.lesson!)) return [];
      seen.add(d.lesson!);
      const lesson = getBundle().lessons.find((l) => l.slug === d.lesson)!;
      const mistakes = lesson.blocks.filter((b): b is MistakeBlock => b.type === "mistake");
      return mistakes.length ? [{ lesson: lesson.titleEn, href: `/roadmap/${d.day}`, mistakes }] : [];
    });
}

/** Question key → area tag, for a placement or final test. */
export function areaOfQuestions(exercise: string): Record<string, string> {
  const tags = new Set(getRoadmap().areas.map((a) => a.tag));
  const ex = getBundle().exercises.find((e) => e.slug === exercise);
  return Object.fromEntries((ex?.questions ?? []).map((q) => [q.key, q.skillTags.find((t) => tags.has(t)) ?? ""]));
}

/** Tests whose questions must not turn up as practice, or the comparison would mean nothing. */
export function roadmapTestSlugs(): Set<string> {
  const { roadmap } = getBundle();
  if (!roadmap) return new Set();
  return new Set([
    roadmap.placement,
    roadmap.final,
    ...roadmap.weeks.flatMap((w) => w.days).flatMap((d) => (d.quiz && (d.type === "assessment" || d.type === "final") ? [d.quiz] : [])),
  ]);
}

/** Page of the programme where an exercise is done, if any. */
export function roadmapHref(exercise: string): string | null {
  const { roadmap } = getBundle();
  if (!roadmap) return null;
  if (exercise === roadmap.placement) return "/roadmap/placement";
  const day = roadmap.weeks.flatMap((w) => w.days).find((d) => d.quiz === exercise);
  return day ? `/roadmap/${day.day}` : null;
}

/** First days that train each area, for advice after the placement test. */
export function daysByArea(perArea = 3): Record<string, { day: number; title: string }[]> {
  const days = roadmapDays().filter((d) => d.type === "learn" || d.type === "vocabulary");
  return Object.fromEntries(
    getRoadmap().areas.map(({ tag }) => [
      tag,
      days
        .filter((d) => d.area === tag)
        .slice(0, perArea)
        .map((d) => ({ day: d.day, title: d.titleEn })),
    ]),
  );
}
