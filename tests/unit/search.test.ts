import { describe, expect, it } from "vitest";

import { matchesSearch } from "@/lib/search";
import { normalizeForSearch } from "@/lib/utils";

describe("normalizeForSearch", () => {
  it("strips Vietnamese diacritics, including đ", () => {
    expect(normalizeForSearch("Môi trường")).toBe("moi truong");
    expect(normalizeForSearch("Đề kiểm tra")).toBe("de kiem tra");
    expect(normalizeForSearch("  Lớp   6 ")).toBe("lop 6");
  });
});

describe("matchesSearch", () => {
  it("matches Vietnamese without accents", () => {
    expect(matchesSearch("Sổ lỗi sai mistake notebook", "so loi sai")).toBe(true);
  });
  it("matches English, case-insensitive", () => {
    expect(matchesSearch("IELTS Academy luyện thi", "ielts")).toBe(true);
  });
  it("requires every typed word", () => {
    expect(matchesSearch("Test Center đề thi", "de thi")).toBe(true);
    expect(matchesSearch("Test Center đề thi", "de grammar")).toBe(false);
  });
  it("matches everything for an empty query", () => {
    expect(matchesSearch("anything", "   ")).toBe(true);
  });
});
