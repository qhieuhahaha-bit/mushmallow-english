import { normalizeForSearch } from "@/lib/utils";
import type { Unit, Word } from "@/types/content";

export interface DictionaryEntry {
  word: Word;
  unit: Pick<Unit, "level" | "order" | "title">;
  /** From the extra words of the lesson, not from the HSK list. */
  isExtra: boolean;
  /** Pinyin in lowercase and without spaces, with tone marks and without. */
  pinyin: string;
  plainPinyin: string;
  /** Padded with spaces, so that whole words can be found in them. */
  meaning: string;
  plainMeaning: string;
  hanViet: string;
  plainHanViet: string;
}

const HAN = /\p{Script=Han}/u;

const lower = (text: string) => text.normalize("NFC").toLowerCase();
const joined = (text: string) => text.replace(/[\s'’·-]/g, "");
/** Every sense stands between bars: "| bạn | người bạn |". */
const senses = (text: string) => `| ${text.replace(/\s*[,;:/()…“”"]+\s*/g, " | ").trim()} |`;

export function toEntry(word: Word, { level, order, title }: Unit, isExtra: boolean): DictionaryEntry {
  const meaning = senses(lower(word.meaning));
  const hanViet = senses(lower(word.hanViet ?? ""));
  return {
    word,
    unit: { level, order, title },
    isExtra,
    pinyin: joined(lower(word.pinyin)),
    plainPinyin: joined(normalizeForSearch(word.pinyin)),
    meaning,
    plainMeaning: normalizeForSearch(meaning),
    hanViet,
    plainHanViet: normalizeForSearch(hanViet),
  };
}

function scoreHanzi(hanzi: string, query: string): number {
  if (hanzi === query) return 100;
  if (hanzi.startsWith(query)) return 80;
  if (hanzi.includes(query)) return 60;
  // A whole sentence was typed: list the words in it, longer ones first.
  return query.includes(hanzi) ? 20 + Math.min(hanzi.length, 9) : 0;
}

/** How well a field of senses fits: as a whole sense, as whole words, as the beginning of a word, or as scattered words. */
function scoreSenses(field: string, query: string, [whole, words, start]: [number, number, number]): number {
  if (field.includes(`| ${query} |`)) return whole;
  if (field.includes(` ${query} `)) return words;
  if (query.length > 1 && field.includes(` ${query}`)) return start;
  const all = query.split(" ");
  return all.length > 1 && all.every((part) => field.includes(` ${part} `)) ? 10 : 0;
}

/**
 * Finds words by characters, pinyin, Vietnamese meaning or Sino-Vietnamese reading, best match first.
 * Marks typed by the learner count; without them "ban" finds "bạn", "bán" and "bàn".
 */
export function searchDictionary(entries: readonly DictionaryEntry[], text: string): DictionaryEntry[] {
  const query = lower(text).replace(/\s+/g, " ").trim();
  if (!query) return [];

  let score: (entry: DictionaryEntry) => number;
  if (HAN.test(query)) {
    const hanzi = [...query].filter((char) => HAN.test(char)).join("");
    score = ({ word }) => scoreHanzi(word.hanzi, hanzi);
  } else {
    const plain = normalizeForSearch(query);
    const isPlain = plain === query;
    // "lv" is how ü is typed, and "hao3" how a tone is.
    const syllables = joined(isPlain ? plain.replace(/v/g, "u").replace(/(?<=[a-z])[0-5]/g, "") : query);
    score = (entry) => {
      const pinyin = isPlain ? entry.plainPinyin : entry.pinyin;
      const meaning = isPlain ? entry.plainMeaning : entry.meaning;
      const hanViet = isPlain ? entry.plainHanViet : entry.hanViet;
      return Math.max(
        pinyin === syllables ? 92 : syllables.length > 1 && pinyin.startsWith(syllables) ? 50 : 0,
        scoreSenses(meaning, query, [95, 70, 35]),
        scoreSenses(hanViet, query, [85, 45, 30]),
      );
    };
  }

  return entries
    .map((entry) => ({ entry, score: score(entry) }))
    .filter((match) => match.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(a.entry.isExtra) - Number(b.entry.isExtra) ||
        a.entry.unit.level - b.entry.unit.level ||
        a.entry.word.hanzi.length - b.entry.word.hanzi.length,
    )
    .map((match) => match.entry);
}
