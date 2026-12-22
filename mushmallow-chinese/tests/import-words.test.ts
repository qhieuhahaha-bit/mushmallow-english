import { describe, expect, it } from "vitest";

import { parseCsv, toCsv } from "../scripts/lib/csv.mjs";
import { importWords } from "../scripts/lib/import-words.mjs";
import { draftPinyin, pinyinMatches } from "../scripts/lib/pinyin.mjs";

const row = (over: Record<string, string> = {}) => ({
  level: "1",
  unit: "1",
  hanzi: "学生",
  meaning: "học sinh",
  example_hanzi: "他是学生。",
  example_vi: "Anh ấy là học sinh.",
  ...over,
});

describe("csv", () => {
  it("round-trips commas, quotes and line breaks", () => {
    const rows = [{ a: 'x, "y"', b: "1\n2" }];
    expect(parseCsv(toCsv(["a", "b"], rows))).toEqual(rows);
  });
  it("refuses a row shifted by an unquoted comma", () => {
    expect(() => parseCsv("a,b\n1,2, 3")).toThrow("Dòng 2");
  });
  it("reads semicolon files from Excel", () => {
    expect(parseCsv("\uFEFFa;b\r\n1;2,5\r\n")).toEqual([{ a: "1", b: "2,5" }]);
  });
});

describe("pinyinMatches", () => {
  it("accepts tone changes, neutral tones and final r", () => {
    for (const [h, p] of [
      ["一起", "yìqǐ"],
      ["不是", "bú shì"],
      ["学生", "xuésheng"],
      ["哪儿", "nǎr"],
      ["女儿", "nǚ'ér"],
    ] as const)
      expect(pinyinMatches(h, p), h).toBe(true);
  });
  it("rejects a wrong tone, a wrong syllable and a missing syllable", () => {
    for (const p of ["mái", "mai", "mà", "mǎi mǎi"]) expect(pinyinMatches("买", p), p).toBe(p === "mai");
    expect(pinyinMatches("学生", "xué")).toBe(false);
  });
});

describe("importWords", () => {
  it("fills in pinyin and part of speech, and numbers the new unit", () => {
    const { units, errors } = importWords([], [row()]);
    expect(errors).toEqual([]);
    expect(units[0]).toMatchObject({ id: "hsk1-01", mark: "学" });
    expect(units[0]!.words[0]).toMatchObject({ id: "hsk1-xuesheng", pinyin: "xuéshēng", pos: ["noun"] });
    expect(units[0]!.words[0]!.example.pinyin).toBe(draftPinyin("他是学生。"));
  });

  it("updates a word in place and keeps its id, without changing its input", () => {
    const first = importWords([], [row()]).units;
    const { units, counts } = importWords(first, [row({ meaning: "sinh viên, học sinh" })]);
    expect(counts).toEqual({ added: 0, updated: 1 });
    expect(units[0]!.words).toHaveLength(1);
    expect(units[0]!.words[0]!.meaning).toBe("sinh viên, học sinh");
    expect(first[0]!.words[0]!.meaning).toBe("học sinh");
  });

  it("gives words that sound alike different ids", () => {
    const he = row({ hanzi: "他", meaning: "anh ấy", example_hanzi: "他很忙。" });
    const she = row({ hanzi: "她", meaning: "cô ấy", example_hanzi: "她很忙。" });
    expect(importWords([], [he, she]).units[0]!.words.map((w) => w.id)).toEqual(["hsk1-ta", "hsk1-ta-2"]);
  });

  it("reports bad rows, duplicates in another unit and gaps between units", () => {
    const errors = (rows: Record<string, string>[]) => importWords([], rows).errors.join("\n");
    expect(errors([row({ meaning: "" })])).toContain("thiếu meaning");
    expect(errors([row({ pinyin: "xuéxiào" })])).toContain("không khớp");
    expect(errors([row({ pos: "danh từ" })])).toContain("pos không hợp lệ");
    expect(errors([row(), row({ unit: "2" })])).toContain("đã có ở bài hsk1-01");
    expect(errors([row({ unit: "3" })])).toContain("liên tục");
  });

  it("warns when the syllabus puts the word at another level", () => {
    expect(importWords([], [row({ level: "2" })]).warnings.join()).toContain("HSK 1");
  });
});
