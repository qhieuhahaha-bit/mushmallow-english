import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { wordAnchor } from "@/lib/anchors";
import { exercisesFor, getBundle, lessonsFor, toPublicQuestion, unitsOf } from "@/lib/content/repository";
import { questionSchema } from "@/lib/content/schema";
import { searchDocs } from "@/lib/content/search-index";
import { search } from "@/lib/search-engine";

describe("content repository", () => {
  it("loads the real content without problems", () => {
    const bundle = getBundle();
    expect(unitsOf(6)).toHaveLength(12);
    expect(lessonsFor(6, "grammar").map((l) => l.slug)).toContain("g6-present-simple");
    expect(exercisesFor(6).length).toBeGreaterThan(0);
    expect(bundle.exercises.every((e) => e.questions.length > 0)).toBe(true);
  });

  it("never sends answers or explanations to the browser", () => {
    for (const e of getBundle().exercises) {
      for (const q of e.questions) {
        const pub = JSON.stringify(toPublicQuestion(q, e.map));
        expect(pub).not.toContain("explanation");
        // Check field names, not text: an option may itself be the word "answer".
        expect(Object.keys(toPublicQuestion(q, e.map))).not.toContain("answer");
      }
    }
  });

  it("maps choice options to ids and shuffles sentence fragments stably", () => {
    const mcq = questionSchema.parse({
      key: "t-1",
      type: "mcq",
      prompt: "I ___ a student.",
      options: ["am", "is", "are"],
      answer: "am",
      explanationVi: "I đi với am.",
    });
    expect(toPublicQuestion(mcq)).toMatchObject({ options: [{ id: "a", text: "am" }, { id: "b" }, { id: "c" }] });

    const order = questionSchema.parse({
      key: "t-2",
      type: "sentence_order",
      prompt: "every day / walks / to school / my brother",
      answer: "My brother walks to school every day.",
      explanationVi: "S + V + nơi chốn + thời gian.",
    });
    const a = toPublicQuestion(order);
    const b = toPublicQuestion(order);
    expect(a).toEqual(b);
    if (a.type !== "sentence_order") throw new Error("wrong type");
    expect([...a.fragments].sort()).toEqual(["every day", "my brother", "to school", "walks"]);
  });
});

describe("content search", () => {
  const find = (q: string) => search(searchDocs(), q);

  it("finds words, lessons and texts that use or relate to a word", () => {
    const hits = find("crime");
    expect(new Set(hits.map((h) => h.kind))).toEqual(new Set(["word", "topic", "lesson", "practice", "prompt"]));
    expect(hits.some((h) => h.kind === "word" && /^\/ielts\/.+\/vocabulary\/.+#word-/.test(h.href))).toBe(true);
    expect(hits.some((h) => h.title.toLowerCase().includes("criminal") || h.note?.toLowerCase().includes("criminal"))).toBe(true);
  });

  it("matches Vietnamese with and without accents", () => {
    expect(find("tội phạm").length).toBeGreaterThan(0);
    expect(find("toi pham").length).toBeGreaterThan(0);
    expect(find("moi truong").some((h) => h.title.toLowerCase().includes("environment"))).toBe(true);
  });

  it("forgives one slip and ignores short or unknown queries", () => {
    expect(find("enviroment").length).toBeGreaterThan(0);
    expect(find("a")).toEqual([]);
    expect(find("xyzxyz")).toEqual([]);
  });

  it("only links to pages that are generated", () => {
    expect(searchDocs().some((d) => d.href.startsWith("/ielts/advanced/ipa/"))).toBe(true);
    expect(searchDocs().some((d) => d.href.startsWith("/ielts/upper-intermediate/ipa/"))).toBe(true);
  });

  it("makes clean anchors", () => {
    expect(wordAnchor("Pocket money")).toBe("word-pocket-money");
    expect(wordAnchor("get on (with)", "family")).toBe("family-get-on-with");
  });
});
