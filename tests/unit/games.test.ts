import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildRounds, canPlay, makeRng, normalizeAnswer, usableWords } from "@/lib/games/builders";
import { gameSources, getGamePool } from "@/lib/games/pool";
import { GAMES, roundCount, type GamePool } from "@/lib/games/types";

const w = (headword: string, meaningVi: string, pos = "n", example?: string) => ({
  headword,
  pos,
  kind: "word" as const,
  ipa: "/x/",
  meaningVi,
  exampleEn: example ?? `I like the ${headword} very much.`,
  exampleVi: `Tôi thích ${meaningVi}.`,
});
const pool: GamePool = {
  words: [
    w("apple", "quả táo"),
    w("bread", "bánh mì"),
    w("water", "nước"),
    w("house", "ngôi nhà"),
    w("garden", "khu vườn"),
    w("window", "cửa sổ"),
  ],
  questions: [1, 2, 3].map((n) => ({
    key: `q${n}`,
    prompt: `She ___ ${n}`,
    options: ["is", "are", "am"],
    answer: "is",
    explanationVi: "x",
  })),
};

describe("game rounds", () => {
  it("builds rounds for all ten games from a small pool", () => {
    for (const g of GAMES) {
      expect(canPlay(g.slug, pool), g.slug).toBe(true);
      const rounds = buildRounds(g.slug, pool, makeRng(7));
      expect(rounds.length, g.slug).toBeGreaterThan(0);
      expect(rounds.reduce((n, r) => n + roundCount(r), 0)).toBeGreaterThan(0);
    }
  });

  it("gives exactly one right option among four different ones", () => {
    for (const g of ["multiple-choice", "listening-quiz", "fill-in-the-blanks", "vocabulary-race"] as const) {
      for (const r of buildRounds(g, pool, makeRng(3))) {
        if (r.kind !== "choice") throw new Error("choice expected");
        expect(r.options).toHaveLength(4);
        expect(new Set(r.options).size).toBe(4);
        expect(r.options.filter((o) => o === r.answer)).toHaveLength(1);
      }
    }
  });

  it("blanks the headword and never leaves the answer in the sentence", () => {
    for (const r of buildRounds("fill-in-the-blanks", pool, makeRng(1))) {
      if (r.kind !== "choice") throw new Error();
      expect(r.prompt).toContain("_____");
      expect(r.prompt.toLowerCase()).not.toContain(r.answer.toLowerCase());
    }
  });

  it("scrambles words and sentences into something different from the answer", () => {
    for (const r of buildRounds("word-scramble", pool, makeRng(5))) {
      if (r.kind !== "type") throw new Error();
      expect(r.prompt.replace(/ /g, "").toLowerCase()).not.toBe(r.answers[0]);
      expect([...r.prompt.replace(/ /g, "").toLowerCase()].sort()).toEqual([...r.answers[0]].sort());
    }
    for (const r of buildRounds("sentence-building", pool, makeRng(5))) {
      if (r.kind !== "order") throw new Error();
      expect(r.words.join(" ")).not.toBe(r.answer);
      expect([...r.words].sort()).toEqual(r.answer.split(" ").sort());
    }
  });

  it("is repeatable with the same seed and varies with another", () => {
    const a = JSON.stringify(buildRounds("multiple-choice", pool, makeRng(11)));
    expect(JSON.stringify(buildRounds("multiple-choice", pool, makeRng(11)))).toBe(a);
    expect(JSON.stringify(buildRounds("multiple-choice", pool, makeRng(12)))).not.toBe(a);
  });

  it("skips words that do not suit a game", () => {
    const odd: GamePool = { ...pool, words: [...pool.words, w("look up", "tra cứu", "phrasal verb")] };
    expect(usableWords("word-scramble", odd).map((x) => x.headword)).not.toContain("look up");
    expect(canPlay("grammar-challenge", { words: [], questions: [] })).toBe(false);
  });

  it("normalises typed answers", () => {
    expect(normalizeAnswer("  Apple. ")).toBe("apple");
  });
});

describe("game sources", () => {
  it("offers real grade 6 and IELTS Beginner words, and every game can be played on them", () => {
    const sources = gameSources();
    for (const id of ["g6", "beginner"] as const) {
      const s = sources.find((x) => x.id === id)!;
      expect(s.words).toBeGreaterThan(50);
      expect(s.scopes.length).toBeGreaterThan(3);
      const p = getGamePool(id);
      for (const g of GAMES) expect(canPlay(g.slug, p), `${id} ${g.slug}`).toBe(true);
    }
    expect(sources.find((x) => x.id === "g8")!.words).toBe(0);
  });

  it("narrows to one unit and keeps test questions out of the grammar game", () => {
    const all = getGamePool("g6");
    const u1 = getGamePool("g6", "1");
    expect(u1.words.length).toBeGreaterThan(0);
    expect(u1.words.length).toBeLessThan(all.words.length);
    expect(all.questions.some((q) => q.key.startsWith("g6-gk1-") || q.key.startsWith("g6-ck1-"))).toBe(false);
  });
});
