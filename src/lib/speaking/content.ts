import "server-only";

import { ieltsTopics } from "@/lib/content/ielts";
import { getBundle } from "@/lib/content/repository";
import type { LexicalItem, PromptFile } from "@/lib/content/schema";
import { promptQuestions } from "@/lib/content/validate";
import { spread } from "@/lib/learning/roadmap-core";
import { IELTS_LEVELS } from "@/lib/navigation";

import type { StudioPrompt } from "./prompt";

export const speakingPrompts = () => {
  const order = IELTS_LEVELS.map((l) => l.slug as string);
  return getBundle()
    .prompts.filter((p) => p.skill === "speaking")
    .sort((a, b) => a.task.localeCompare(b.task) || order.indexOf(a.level) - order.indexOf(b.level) || a.position - b.position);
};

/** Words and collocations of the prompt's topics: collocations first, they help speaking most. */
export function topicWords(slugs: string[]): LexicalItem[] {
  const topics = IELTS_LEVELS.flatMap((l) => ieltsTopics(l.slug)).filter((t) => slugs.includes(t.topic.slug));
  const items = topics.flatMap((t) => t.lists.flatMap((l) => l.items));
  const unique = [...new Map(items.map((i) => [i.headword.toLowerCase(), i])).values()];
  const phrases = unique.filter((i) => i.type !== "word");
  return [...phrases, ...unique.filter((i) => i.type === "word")];
}

export function toStudioPrompt(p: PromptFile): StudioPrompt {
  return {
    slug: p.slug,
    title: p.title.replace(/^Part \d:\s*/, ""),
    part: Number(p.task.slice(-1)) as 1 | 2 | 3,
    level: p.level,
    text: p.text,
    questions: promptQuestions(p.text),
    questionTypes: p.questionTypes ?? [],
    cueCard: p.cueCard ?? [],
    hints: spread(topicWords(p.vocabTopics ?? []), 10).map((w) => ({ en: w.headword, vi: w.meaningVi })),
  };
}

/** The prompts a mock test or examiner session draws from, without hints. */
export interface PaperPrompt {
  slug: string;
  title: string;
  part: 1 | 2 | 3;
  level: string;
  text: string;
  questions: string[];
  cueCard: string[];
  topics: string[];
}

export const paperPrompts = (): PaperPrompt[] =>
  speakingPrompts().map((p) => {
    const { slug, title, part, level, text, questions, cueCard } = toStudioPrompt(p);
    return { slug, title, part, level, text, questions, cueCard, topics: p.vocabTopics ?? [] };
  });
