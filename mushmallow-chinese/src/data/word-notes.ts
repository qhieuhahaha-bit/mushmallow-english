import { getUnits } from "@/data";
import { HSK_LEVELS } from "@/data/hsk-levels";
import relations from "@/data/relations.json";
import { WORDS } from "@/data/words";
import { syllables } from "@/lib/pinyin";
import type { Sentence, Unit, Word, WordLink, WordNote } from "@/types/content";

const FAMILY_SIZE = 8;
const SENTENCE_COUNT = 2;

const ALL = [...WORDS.values()];
const units = HSK_LEVELS.flatMap(getUnits);
/** In learning order, so a word is shown in the easiest sentences first. */
const SENTENCES: Sentence[] = units.flatMap((unit) => [
  ...unit.words.map((word) => word.example),
  ...unit.grammar.flatMap((point) => point.examples),
  ...unit.ordering.map((exercise) => exercise.sentence),
]);

const toLink = ({ id, hanzi, pinyin, meaning }: Word): WordLink => ({ id, hanzi, pinyin, meaning });

/** Each character with its reading, or none when the pinyin does not line up (as in 哪儿, nǎr). */
function readings(word: Word): Map<string, string> {
  const chars = [...word.hanzi.replace(/儿$/, "")];
  const parts = syllables(word.pinyin.replace(/r$/, ""));
  return new Map(chars.length === parts.length ? chars.map((char, i) => [char, parts[i] ?? ""]) : []);
}

const READINGS = new Map(ALL.map((word) => [word.id, readings(word)]));

const partners = (pairs: string[][], id: string) =>
  pairs
    .flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []))
    .flatMap((other) => WORDS.get(other ?? "") ?? [])
    .map(toLink);

/** Too common to say anything about the word they stand in. */
const PLAIN = new Set("儿子的了们个这那不一有是在上下来去里边面");

function family(word: Word): WordLink[] {
  const own = [...(READINGS.get(word.id) ?? [])].filter(([char]) => word.hanzi.length === 1 || !PLAIN.has(char));
  const byChar = own.map(([char, sound]) =>
    ALL.filter(
      (other) =>
        other.hanzi !== word.hanzi &&
        other.hanzi.length > 1 &&
        other.hanzi.length <= 4 &&
        READINGS.get(other.id)?.get(char) === sound,
    ),
  );
  // Take turns between the characters, so the first one does not fill the whole list.
  const result = new Map<string, WordLink>();
  for (let i = 0; i < FAMILY_SIZE && result.size < FAMILY_SIZE; i++) {
    for (const list of byChar) {
      const other = list[i];
      if (other && result.size < FAMILY_SIZE) result.set(other.hanzi, toLink(other));
    }
  }
  return [...result.values()];
}

function sentences(word: Word): Sentence[] {
  // A single character is often part of another word, or read another way.
  if (word.hanzi.length === 1) return [];
  const found = new Map<string, Sentence>();
  for (const sentence of SENTENCES) {
    if (found.size === SENTENCE_COUNT) break;
    if (sentence.hanzi !== word.example.hanzi && sentence.hanzi.includes(word.hanzi))
      found.set(sentence.hanzi, sentence);
  }
  return [...found.values()];
}

function getNote(word: Word): WordNote {
  const measures: Record<string, string[] | undefined> = relations.measures;
  return {
    antonyms: partners(relations.antonyms, word.id),
    synonyms: partners(relations.synonyms, word.id),
    family: family(word),
    measures: measures[word.id] ?? [],
    sentences: sentences(word),
  };
}

/** Notes for the HSK words of a unit, by word id. Runs at build time, since it reads the whole vocabulary. */
export function getUnitNotes(unit: Unit): Record<string, WordNote> {
  return Object.fromEntries(unit.words.map((word) => [word.id, getNote(word)]));
}
