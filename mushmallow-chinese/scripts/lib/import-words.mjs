import { draftPinyin, pinyinMatches, slug } from "./pinyin.mjs";
import { lookup, syllabusLevel } from "./syllabus.mjs";

export const COLUMNS = [
  "level",
  "unit",
  "hanzi",
  "pinyin",
  "han_viet",
  "meaning",
  "pos",
  "example_hanzi",
  "example_pinyin",
  "example_vi",
];
export const POS = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "numeral",
  "measure",
  "preposition",
  "conjunction",
  "particle",
  "interjection",
  "phrase",
];
const REQUIRED = ["level", "unit", "hanzi", "meaning", "example_hanzi", "example_vi"];

/**
 * Merge CSV rows into units. Returns new units and leaves the given ones untouched.
 * Any error means nothing should be saved; warnings are things worth a second look.
 *
 * @param {import("../../src/types/content").Unit[]} existing
 * @param {Record<string, string>[]} rows
 * @returns {{ units: import("../../src/types/content").Unit[], errors: string[], warnings: string[], counts: { added: number, updated: number } }}
 */
export function importWords(existing, rows) {
  const units = structuredClone(existing);
  const errors = [];
  const warnings = [];
  const counts = { added: 0, updated: 0 };

  rows.forEach((row, index) => {
    const at = `Dòng ${index + 2} (${row.hanzi || "?"})`;
    const missing = REQUIRED.filter((name) => !row[name]);
    if (missing.length > 0) return errors.push(`${at}: thiếu ${missing.join(", ")}`);
    const level = Number(row.level);
    const order = Number(row.unit);
    if (![1, 2, 3, 4, 5, 6, 7].includes(level)) return errors.push(`${at}: level phải từ 1 đến 7 (7 là HSK 7–9)`);
    if (!Number.isInteger(order) || order < 1) return errors.push(`${at}: unit phải là số nguyên từ 1`);

    const entries = lookup(row.hanzi);
    const entry = entries.find((e) => e.level === syllabusLevel(level)) ?? entries[0];
    const pinyin = row.pinyin || entry?.pinyin || draftPinyin(row.hanzi);
    if (!pinyinMatches(row.hanzi, pinyin)) return errors.push(`${at}: pinyin "${pinyin}" không khớp chữ Hán`);
    const examplePinyin = row.example_pinyin || draftPinyin(row.example_hanzi);
    if (!pinyinMatches(row.example_hanzi, examplePinyin)) {
      return errors.push(`${at}: pinyin câu ví dụ "${examplePinyin}" không khớp chữ Hán`);
    }
    const pos = row.pos ? row.pos.split(/[|/]/).map((p) => p.trim()) : (entry?.pos ?? []);
    const unknown = pos.filter((p) => !POS.includes(p));
    if (unknown.length > 0) return errors.push(`${at}: pos không hợp lệ: ${unknown.join(", ")}`);

    if (!row.example_hanzi.includes(row.hanzi)) warnings.push(`${at}: câu ví dụ không chứa từ này`);
    if (!entry) warnings.push(`${at}: không có trong đề cương HSK 3.0`);
    else if (entry.level !== syllabusLevel(level)) warnings.push(`${at}: đề cương xếp ở HSK ${entry.level}`);

    const id = `hsk${level}-${String(order).padStart(2, "0")}`;
    let unit = units.find((u) => u.id === id);
    if (!unit) {
      unit = {
        id,
        level,
        order,
        title: `Bài ${order}`,
        titleZh: row.hanzi,
        mark: [...row.hanzi][0],
        description: "",
        words: [],
        extra: [],
        grammar: [],
        ordering: [],
      };
      units.push(unit);
      warnings.push(`${at}: tạo bài mới ${id}, hãy sửa title và description trong file JSON`);
    }

    const same = (word) => word.hanzi === row.hanzi && slug(word.pinyin) === slug(pinyin);
    const owner = units.find((u) => u !== unit && u.words.some(same));
    if (owner) return errors.push(`${at}: từ này đã có ở bài ${owner.id}`);

    const old = unit.words.find(same);
    const taken = new Set(units.flatMap((u) => u.words.map((w) => w.id)));
    const base = `hsk${level}-${slug(pinyin)}`;
    let wordId = old?.id ?? base;
    for (let n = 2; !old && taken.has(wordId); n++) wordId = `${base}-${n}`;
    const word = {
      id: wordId,
      hanzi: row.hanzi,
      pinyin,
      meaning: row.meaning,
      ...(row.han_viet ? { hanViet: row.han_viet } : {}),
      pos: pos.length > 0 ? pos : ["phrase"],
      example: { hanzi: row.example_hanzi, pinyin: examplePinyin, vi: row.example_vi },
    };
    if (old) Object.assign(old, word);
    else unit.words.push(word);
    counts[old ? "updated" : "added"]++;
  });

  units.sort((a, b) => a.level - b.level || a.order - b.order);
  for (const level of [1, 2, 3, 4, 5, 6, 7]) {
    units
      .filter((u) => u.level === level)
      .forEach((unit, i) => {
        if (unit.order !== i + 1) errors.push(`HSK ${level}: thiếu bài ${i + 1}, số bài phải liên tục`);
      });
  }
  return { units, errors: [...new Set(errors)], warnings, counts };
}
