import { describe, expect, it } from "vitest";

import { DICTIONARY } from "@/data/dictionary";
import { searchDictionary } from "@/lib/dictionary";

const find = (query: string) => searchDictionary(DICTIONARY, query).map(({ word }) => word.hanzi);

describe("dictionary", () => {
  it("lists every spelling once", () => {
    const spellings = DICTIONARY.map(({ word, pinyin }) => word.hanzi + pinyin);
    expect(new Set(spellings).size).toBe(spellings.length);
    expect(DICTIONARY.length).toBeGreaterThan(12_000);
  });

  it("finds words by characters, and the words of a sentence", () => {
    expect(find("学习")[0]).toBe("学习");
    expect(find("学").slice(0, 30)).toContain("学生");
    expect(find("我喜欢学习汉语。")).toEqual(expect.arrayContaining(["喜欢", "学习", "汉语", "我"]));
  });

  it("finds words by pinyin, with or without tones, spaces and ü", () => {
    for (const query of ["xuexi", "xué xí", "xuéxí", "xue2xi2", "Xue Xi"]) expect(find(query)[0], query).toBe("学习");
    expect(find("lvxing").slice(0, 3)).toContain("旅行");
    expect(find("nǚ")[0]).toBe("女");
  });

  it("finds words by Vietnamese meaning and Sino-Vietnamese reading", () => {
    expect(find("cảm ơn").slice(0, 5)).toContain("谢谢");
    expect(find("cam on").slice(0, 5)).toContain("谢谢");
    expect(find("bạn bè").slice(0, 5)).toContain("朋友");
    expect(find("hoc sinh").slice(0, 5)).toContain("学生");
    expect(find("đồng ý").slice(0, 5)).toContain("同意");
  });

  it("finds nothing for an empty or unknown text", () => {
    expect(find("  ")).toEqual([]);
    expect(find("zzzz")).toEqual([]);
  });
});
