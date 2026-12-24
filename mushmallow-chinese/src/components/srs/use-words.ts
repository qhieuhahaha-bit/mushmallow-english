"use client";

import { useEffect, useState } from "react";

import type { Word } from "@/types/content";

/** The whole vocabulary, loaded after the page itself. null until it arrives. */
export function useWords(): ReadonlyMap<string, Word> | null {
  const [words, setWords] = useState<ReadonlyMap<string, Word> | null>(null);
  useEffect(() => {
    let active = true;
    void import("@/data/words").then((module) => {
      if (active) setWords(module.WORDS);
    });
    return () => {
      active = false;
    };
  }, []);
  return words;
}
