import { getUnits } from "@/data";
import { HSK_LEVELS } from "@/data/hsk-levels";
import type { Word } from "@/types/content";

/** Every word by id, extra words included. Load it with `import()` from client code, since it holds the whole vocabulary. */
export const WORDS: ReadonlyMap<string, Word> = new Map(
  HSK_LEVELS.flatMap(getUnits).flatMap((unit) =>
    [...unit.words, ...unit.extra].map((word) => [word.id, word] as const),
  ),
);
