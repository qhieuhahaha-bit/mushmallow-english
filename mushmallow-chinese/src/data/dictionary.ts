import { getUnits } from "@/data";
import { HSK_LEVELS } from "@/data/hsk-levels";
import { toEntry, type DictionaryEntry } from "@/lib/dictionary";

const spelling = (entry: DictionaryEntry) => `${entry.word.hanzi} ${entry.pinyin}`;

/**
 * Every word with the lesson that teaches it. A word taught twice is listed once, where it is an HSK word
 * if it is one anywhere. Load it with `import()` from client code, since it holds the whole vocabulary.
 */
export const DICTIONARY: DictionaryEntry[] = (() => {
  const units = HSK_LEVELS.flatMap(getUnits);
  const all = [
    ...units.flatMap((unit) => unit.words.map((word) => toEntry(word, unit, false))),
    ...units.flatMap((unit) => unit.extra.map((word) => toEntry(word, unit, true))),
  ];
  const seen = new Set<string>();
  return all.filter((entry) => !seen.has(spelling(entry)) && seen.add(spelling(entry)));
})();
