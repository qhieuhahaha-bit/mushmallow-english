import "server-only";

import { getBundle } from "./repository";
import type { PromptFile } from "./schema";

export type LoadedPrompt = PromptFile & { path: string };

export function promptsFor(level: string, skill: "writing" | "speaking"): LoadedPrompt[] {
  return getBundle()
    .prompts.filter((p) => p.level === level && p.skill === skill)
    .sort((a, b) => a.position - b.position);
}

export function findPrompt(slug: string): LoadedPrompt | null {
  return getBundle().prompts.find((p) => p.slug === slug) ?? null;
}
