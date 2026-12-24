import { pinyin } from "pinyin-pro";

import { lookup } from "./syllabus.mjs";

const strip = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300\u0301\u0304\u030c]/g, "")
    .normalize("NFC");
const letters = (text) =>
  text
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}]/gu, "");
const isHan = (char) => /\p{Script=Han}/u.test(char);

/** Spoken tones of 一 and 不, which dictionaries list under one reading only. */
const SPOKEN = { 一: ["yī", "yí", "yì"], 不: ["bù", "bú"] };

/**
 * True when every character can be read the way `text` spells it. Accepts any dictionary
 * reading, the neutral tone, and 儿 written as a final "r", but not a wrong tone or syllable.
 */
export function pinyinMatches(hanzi, text) {
  const chars = [...hanzi].filter(isHan);
  const target = letters(text);
  const match = (i, at) => {
    if (i === chars.length) return at === target.length;
    const readings = new Set(SPOKEN[chars[i]] ?? pinyin(chars[i], { multiple: true, type: "array" }));
    for (const reading of [...readings]) readings.add(strip(reading));
    if (chars[i] === "儿") readings.add("r");
    return [...readings].some((r) => target.startsWith(r, at) && match(i + 1, at + r.length));
  };
  return match(0, 0);
}

const PUNCTUATION = { "，": ",", "。": ".", "！": "!", "？": "?", "、": ",", "；": ";", "：": ":" };

/**
 * Pinyin for a word or sentence, written the way this app writes it. Words found in the syllabus
 * use its spelling, which has the right neutral tones. Still a draft: check names and particles.
 */
export function draftPinyin(hanzi) {
  const chars = [...hanzi];
  const readings = chars.map((char, i) =>
    isHan(char) ? pinyin(hanzi, { type: "array", toneSandhi: true, nonZh: "spaced" })[i] : char,
  );
  const parts = [];
  for (let i = 0; i < chars.length;) {
    const size = [4, 3, 2].find((n) => i + n <= chars.length && lookup(chars.slice(i, i + n).join("")).length === 1);
    if (size) parts.push(lookup(chars.slice(i, i + size).join(""))[0].pinyin);
    else if (chars[i] === "儿" && i > 0) parts.push(`${parts.pop()}r`);
    // Between a verb and how it is done, which is nearly every 得 standing alone.
    else if (chars[i] === "得") parts.push("de");
    else parts.push(PUNCTUATION[chars[i]] ?? readings[i]);
    i += size ?? 1;
  }
  const text = parts.join(" ").replace(/\s+([,.!?;:])/g, "$1");
  if (!/[。！？]$/.test(hanzi)) return text;
  return text.replace(/(^|[.!?] )(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase());
}

/** "nǐ hǎo" → "ni-hao" */
export function slug(text) {
  return strip(text.toLowerCase())
    .replace(/ü/g, "v")
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "");
}
