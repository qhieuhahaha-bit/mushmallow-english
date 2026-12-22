import "server-only";

import { IELTS_LEVELS } from "@/lib/navigation";

import { PATTERNS, type CollocationCard, type PatternInfo } from "./collocation-patterns";
import { ieltsTopics } from "./ielts";
import type { CollocationPattern, LexicalItem } from "./schema";

type Loaded = CollocationCard & { pattern: CollocationPattern };

/** Every IELTS collocation once, with its topic and level. */
function all(): Loaded[] {
  const seen = new Map<string, Loaded>();
  for (const level of IELTS_LEVELS) {
    for (const t of ieltsTopics(level.slug)) {
      for (const i of t.lists.flatMap((l) => l.items)) {
        const key = i.headword.toLowerCase();
        if (i.type !== "collocation" || seen.has(key)) continue;
        seen.set(key, { ...card(i), topic: t.topic.titleVi, level: level.slug, pattern: i.pattern ?? "other" });
      }
    }
  }
  return [...seen.values()];
}

const card = (i: LexicalItem) => ({
  text: i.headword,
  pos: i.pos,
  ipa: i.ipa.uk ?? null,
  cefr: i.cefr ?? null,
  meaningVi: i.meaningVi,
  definitionEn: i.definitionEn ?? null,
  usageVi: i.usageVi ?? null,
  example: { en: i.examples[0].en, vi: i.examples[0].vi },
  alternatives: i.synonyms.map((s) => ({ text: s.text, note: s.note ?? null })),
  mistakes: i.commonMistakes,
  reviewed: i.meta.reviewStatus !== "ai_draft",
});

export function collocationsOf(info: PatternInfo): CollocationCard[] {
  return all()
    .filter((c) => c.pattern === info.pattern)
    .sort((a, b) => a.text.localeCompare(b.text))
    .map(({ pattern: _pattern, ...c }) => (void _pattern, c));
}

/** Light list for searching the whole library. */
export const collocationIndex = () =>
  all().map((c) => ({ text: c.text, meaningVi: c.meaningVi, slug: PATTERNS.find((p) => p.pattern === c.pattern)!.slug }));

export const patternCounts = () => {
  const counts = new Map<string, number>();
  for (const c of all()) counts.set(c.pattern, (counts.get(c.pattern) ?? 0) + 1);
  return counts;
};
