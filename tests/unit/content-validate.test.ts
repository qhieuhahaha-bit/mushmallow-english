import { describe, expect, it } from "vitest";

import { validateContent } from "@/lib/content/validate";

const meta = { reviewStatus: "ai_draft", author: "Claude (bản nháp AI)", sources: [] };

const lesson = (slug: string, blocks: unknown[]) => ({
  kind: "lesson",
  level: "g6",
  lessonKind: "grammar",
  slug,
  titleEn: "Present Simple",
  titleVi: "Thì hiện tại đơn",
  meta,
  blocks,
});

const word = (headword: string, ipa = "/wɜːd/") => ({
  headword,
  type: "word",
  ipa: { uk: ipa },
  pos: "n",
  meaningVi: "từ",
  examples: [{ en: "A word.", vi: "Một từ." }],
  meta,
});

const vocab = (items: unknown[]) => ({
  kind: "vocabulary",
  level: "beginner",
  topic: { slug: "t", titleEn: "T", titleVi: "T" },
  group: "vocabulary",
  items,
});

describe("content validation", () => {
  it("accepts well-formed files", () => {
    const r = validateContent([
      { path: "a.json", data: lesson("a", [{ type: "paragraph", text: "Hi" }]) },
      { path: "b.json", data: vocab([word("word")]) },
    ]);
    expect(r.problems).toEqual([]);
    expect(r.bundle.lessons.length + r.bundle.vocabulary.length).toBe(2);
  });

  it("reports duplicates across files", () => {
    const r = validateContent([
      { path: "a.json", data: lesson("same", [{ type: "paragraph", text: "Hi" }]) },
      { path: "b.json", data: lesson("same", [{ type: "paragraph", text: "Hi" }]) },
      { path: "c.json", data: vocab([word("Word")]) },
      { path: "d.json", data: vocab([word("word")]) },
    ]);
    expect(r.problems.map((p) => p.path)).toEqual(["b.json", "d.json"]);
  });

  it("lets a word appear once in each program", () => {
    const foundation = { ...vocab([word("word")]), level: "g6", topic: undefined, unit: 1 };
    const r = validateContent([
      { path: "g6.json", data: foundation },
      { path: "ielts.json", data: vocab([word("word")]) },
      { path: "ielts-again.json", data: vocab([word("word")]) },
    ]);
    expect(r.problems.filter((p) => p.message.includes("đã có")).map((p) => p.path)).toEqual(["ielts-again.json"]);
  });

  it("catches highlights that are not in the sentence", () => {
    const r = validateContent([
      {
        path: "a.json",
        data: lesson("a", [{ type: "example", en: "She plays chess.", vi: "Cô ấy chơi cờ.", highlight: ["play"] }]),
      },
      {
        path: "b.json",
        data: lesson("b", [{ type: "example", en: "She plays chess.", vi: "Cô ấy chơi cờ.", highlight: ["played"] }]),
      },
    ]);
    expect(r.problems).toHaveLength(1);
    expect(r.problems[0].path).toBe("b.json");
  });

  it("requires IPA between slashes", () => {
    const r = validateContent([{ path: "a.json", data: vocab([word("word", "wɜːd")]) }]);
    expect(r.problems[0].where).toBe("items.0.ipa.uk");
  });

  it("requires sources once content is approved", () => {
    const approved = {
      ...lesson("a", [{ type: "paragraph", text: "Hi" }]),
      meta: { ...meta, reviewStatus: "approved" },
    };
    const r = validateContent([{ path: "a.json", data: approved }]);
    expect(r.problems[0].message).toMatch(/nguồn/);
  });
});
