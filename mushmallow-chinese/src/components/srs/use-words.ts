"use client";

import { useModule } from "@/lib/use-module";
import type { Word } from "@/types/content";

const load = () => import("@/data/words").then((module) => module.WORDS);

/** The whole vocabulary, loaded after the page itself. null until it arrives. */
export const useWords = (): ReadonlyMap<string, Word> | null => useModule(load);
