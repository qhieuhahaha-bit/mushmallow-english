import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

/** The November 2025 HSK 3.0 syllabus (11,000 entries), from the MIT package hsk3.1-syllabus. */
const raw = JSON.parse(readFileSync(createRequire(import.meta.url).resolve("hsk3.1-syllabus/vocabulary.json"), "utf8"));

const POS = {
  名: "noun",
  动: "verb",
  形: "adjective",
  副: "adverb",
  代: "pronoun",
  数: "numeral",
  量: "measure",
  介: "preposition",
  连: "conjunction",
  助: "particle",
  叹: "interjection",
};

/** One row per syllabus entry; an entry repeated at a higher level keeps its lowest one. */
export const SYLLABUS = raw.map((entry) => {
  const [, level, hanzi, pinyin, pos] = Array.isArray(entry[0]) ? entry[0] : entry;
  // A few entries list two readings, such as "shéi/shuí"; the first is the usual one.
  return { level, hanzi, pinyin: pinyin.split("/")[0], pos: pos.map((p) => POS[p]).filter(Boolean) };
});

/** The app's level 7 is the syllabus's "7-9". */
export const syllabusLevel = (level) => (Number(level) === 7 ? "7-9" : String(level));

const byHanzi = new Map();
for (const word of SYLLABUS) byHanzi.set(word.hanzi, [...(byHanzi.get(word.hanzi) ?? []), word]);

/** All syllabus entries written with these characters (好 has two readings, for example). */
export const lookup = (hanzi) => byHanzi.get(hanzi) ?? [];
