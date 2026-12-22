import { AMBIGUOUS_ALONE, pickOptions, shuffle } from "@/lib/practice";
import type { Word } from "@/types/content";

type Random = () => number;

export const PAIR_COUNT = 6;
export const QUESTION_COUNT = 10;
export const SPEED_SECONDS = 60;
/** More than anyone answers in a minute. */
const SPEED_QUESTIONS = 80;
const PART_COUNT = 6;

/** The least words a game needs to be worth playing. */
export const MIN_WORDS = 12;

export interface Tile {
  id: string;
  word: Word;
  side: "hanzi" | "meaning";
}

/** Meanings have to fit on a small card, and no two may read the same. */
export function memoryTiles(words: readonly Word[], random: Random = Math.random): Tile[] {
  const chosen: Word[] = [];
  for (const word of shuffle(words, random)) {
    if (chosen.length === PAIR_COUNT) break;
    if (word.hanzi.length > 3 || word.meaning.length > 20) continue;
    if (chosen.some((other) => other.hanzi === word.hanzi || other.meaning === word.meaning)) continue;
    chosen.push(word);
  }
  const tiles = chosen.flatMap((word): Tile[] => [
    { id: `${word.id}-hanzi`, word, side: "hanzi" },
    { id: `${word.id}-meaning`, word, side: "meaning" },
  ]);
  return shuffle(tiles, random);
}

/** 100 for a game without a wasted turn, less for each extra one. */
export const memoryScore = (turns: number) => Math.max(10, 100 - 5 * (turns - PAIR_COUNT));

export interface SpeedQuestion {
  word: Word;
  options: Word[];
}

export function speedQuestions(words: readonly Word[], random: Random = Math.random): SpeedQuestion[] {
  const pool = words.filter((word) => word.hanzi.length <= 4 && !AMBIGUOUS_ALONE.has(word.hanzi));
  return shuffle(pool, random)
    .slice(0, SPEED_QUESTIONS)
    .map((word) => ({ word, options: pickOptions(word, pool, random) }));
}

const MARKS = ["\u0304", "\u0301", "\u030c", "\u0300"];
const THIRD = "\u030c";
const TONE_MARK = /[\u0304\u0301\u030c\u0300]/g;

const plainPinyin = (pinyin: string) => pinyin.normalize("NFD").replace(TONE_MARK, "");

/** Every way to put other tones on the marked syllables; neutral ones stay as they are. */
export function toneVariants(pinyin: string): string[] {
  const plain = pinyin.normalize("NFD");
  const count = plain.match(TONE_MARK)?.length ?? 0;
  const combinations = Array.from({ length: count }).reduce<string[][]>(
    (list) => list.flatMap((marks) => MARKS.map((mark) => [...marks, mark])),
    [[]],
  );
  return combinations.map((marks) => {
    let i = 0;
    return plain.replace(TONE_MARK, () => marks[i++] ?? "").normalize("NFC");
  });
}

/** Two third tones in a row are spoken as second and third, so by ear there would be two right answers. */
const isDoubleThird = (pinyin: string) => pinyin.normalize("NFD").split(THIRD).length > 2;

export interface ToneQuestion {
  word: Word;
  options: string[];
}

export function toneQuestions(words: readonly Word[], random: Random = Math.random): ToneQuestion[] {
  const pool = words.filter(
    ({ hanzi, pinyin }) =>
      hanzi.length <= 2 &&
      !/[一不]/.test(hanzi) &&
      !AMBIGUOUS_ALONE.has(hanzi) &&
      !pinyin.includes(" ") &&
      pinyin.normalize("NFD") !== plainPinyin(pinyin) &&
      !isDoubleThird(pinyin),
  );
  return shuffle(pool, random)
    .slice(0, QUESTION_COUNT)
    .map((word) => {
      const right = word.pinyin.normalize("NFC");
      const all = toneVariants(right);
      // One syllable has exactly four tones: keep them in their usual order.
      if (all.length === 4) return { word, options: all };
      const wrong = all.filter((option) => option !== right && !isDoubleThird(option));
      return { word, options: shuffle([right, ...shuffle(wrong, random).slice(0, 3)], random) };
    });
}

/** A character made of two parts, with a way to remember it. */
export interface Compound {
  hanzi: string;
  parts: string[];
  pinyin: string;
  meaning: string;
  story: string;
}

export interface CompoundQuestion {
  compound: Compound;
  tiles: string[];
}

/** Forms of one component, or shapes that look alike: both on the table would feel like two right answers. */
const LOOKALIKES = ["讠言", "氵水冫", "忄心", "囗口", "亻人", "日曰"];
const isLookalike = (a: string, b: string) => LOOKALIKES.some((group) => group.includes(a) && group.includes(b));

export function compoundQuestions(compounds: readonly Compound[], random: Random = Math.random): CompoundQuestion[] {
  const parts = [...new Set(compounds.flatMap((compound) => compound.parts))];
  return shuffle(compounds, random)
    .slice(0, QUESTION_COUNT)
    .map((compound) => {
      const others = shuffle(
        parts.filter((part) => !compound.parts.some((own) => own === part || isLookalike(own, part))),
        random,
      );
      return { compound, tiles: shuffle([...compound.parts, ...others].slice(0, PART_COUNT), random) };
    });
}

export const isCompound = (compound: Compound, chosen: readonly string[]) =>
  chosen.length === 2 && compound.parts.every((part) => chosen.includes(part));
