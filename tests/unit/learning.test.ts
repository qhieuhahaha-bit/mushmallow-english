import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { wordAnchor } from "@/lib/anchors";
import { exercisesFor, getBundle, lessonsFor, toPublicQuestion, unitsOf } from "@/lib/content/repository";
import { questionSchema } from "@/lib/content/schema";
import { toSearchHit, type SearchRow } from "@/lib/search-results";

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
        const pub = JSON.stringify(toPublicQuestion(q));
        expect(pub).not.toContain("explanation");
        // Check field names, not text: an option may itself be the word "answer".
        expect(Object.keys(toPublicQuestion(q))).not.toContain("answer");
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

describe("search results", () => {
  const always = () => true;
  const base: SearchRow = {
    kind: "lexical_item",
    category: "word",
    slug: null,
    title: "boarding school",
    subtitle: "trường nội trú",
    level_code: "g6",
    topic_slug: "g6-u01-my-new-school",
  };

  it("links words to their card on the unit page", () => {
    expect(toSearchHit(base, always)?.href).toBe("/foundation/6/vocabulary/g6-u01-my-new-school#word-boarding-school");
    expect(toSearchHit({ ...base, category: "phrasal_verb" }, always)?.href).toContain("/phrasal-verbs/");
  });

  it("links lessons by kind and falls back when a page does not exist", () => {
    const lesson = { ...base, kind: "lesson", category: "ipa", slug: "g6-ipa-aa-uh", title: "/ɑː/ and /ʌ/" };
    expect(toSearchHit(lesson, always)?.href).toBe("/foundation/6/ipa/g6-ipa-aa-uh");
    const topic = { ...base, kind: "topic", category: "topic", slug: "g6-u05-natural-wonders" };
    expect(toSearchHit(topic, () => false)?.href).toBe("/foundation/6");
  });

  it("makes clean anchors", () => {
    expect(wordAnchor("Pocket money")).toBe("word-pocket-money");
    expect(wordAnchor("get on (with)", "family")).toBe("family-get-on-with");
  });
});
