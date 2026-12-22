import "server-only";

import { roadmapTestSlugs } from "@/lib/content/roadmap";
import { getBundle } from "@/lib/content/repository";
import type { LevelCode } from "@/lib/content/schema";
import { allTests } from "@/lib/content/tests";
import { IELTS_LEVELS } from "@/lib/navigation";

import { canPlay } from "./builders";
import { GAMES, type GamePool, type GameQuestion, type GameWord } from "./types";

export interface GameScope {
  id: string;
  label: string;
  words: number;
}
export interface GameSource {
  /** Level code: beginner… */
  id: LevelCode;
  label: string;
  words: number;
  scopes: GameScope[];
}

/** Questions inside tests are not given away as game material. */
function testExerciseSlugs() {
  return new Set([...allTests().flatMap((t) => t.parts), ...roadmapTestSlugs()]);
}

const INCLUDED = new Set(["word", "collocation", "phrasal_verb", "idiom"]);

function wordFiles(level: LevelCode) {
  return getBundle().vocabulary.filter((f) => f.level === level);
}

/** Levels that have vocabulary, each with the topics a learner can narrow to. */
export function gameSources(): GameSource[] {
  const levels = IELTS_LEVELS.map((l) => ({ id: l.slug as LevelCode, label: `IELTS ${l.title}` }));
  return levels.map(({ id, label }) => {
    const scopes = new Map<string, GameScope>();
    let words = 0;
    for (const f of wordFiles(id)) {
      words += f.items.length;
      const t = f.resolvedTopic;
      if (!t) continue;
      const s = scopes.get(t.slug) ?? { id: t.slug, label: t.titleEn, words: 0 };
      s.words += f.items.length;
      scopes.set(t.slug, s);
    }
    const sorted = [...scopes.values()].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    return { id, label, words, scopes: sorted };
  });
}

/** Words and grammar questions of a level, optionally narrowed to one topic. */
export function getGamePool(level: LevelCode, scope?: string): GamePool {
  const { exercises } = getBundle();
  const inScope = (t: { slug: string } | null) => !scope || t?.slug === scope;

  const seen = new Set<string>();
  const words: GameWord[] = [];
  for (const f of wordFiles(level)) {
    if (!inScope(f.resolvedTopic)) continue;
    for (const i of f.items) {
      if (!INCLUDED.has(i.type)) continue;
      const key = `${i.type}:${i.headword.toLowerCase()}:${i.pos}`;
      if (seen.has(key)) continue;
      seen.add(key);
      words.push({
        headword: i.headword,
        pos: i.pos,
        kind: i.type,
        ipa: i.ipa.uk ?? null,
        meaningVi: i.meaningVi,
        exampleEn: i.examples[0]?.en ?? null,
        exampleVi: i.examples[0]?.vi ?? null,
      });
    }
  }

  const inTests = testExerciseSlugs();
  const questions: GameQuestion[] = [];
  for (const e of exercises) {
    if (e.level !== level || inTests.has(e.slug) || !inScope(e.resolvedTopic)) continue;
    for (const q of e.questions) {
      if (q.type !== "mcq" || !q.prompt.trim() || !q.skillTags.some((t) => t.startsWith("grammar."))) continue;
      questions.push({
        key: q.key,
        prompt: q.prompt,
        options: q.options,
        answer: q.answer,
        explanationVi: q.explanationVi,
      });
    }
  }
  return { words, questions };
}

/** Which games a pool can run, for the source picker. */
export function playableGames(pool: GamePool) {
  return GAMES.filter((g) => canPlay(g.slug, pool)).map((g) => g.slug);
}
