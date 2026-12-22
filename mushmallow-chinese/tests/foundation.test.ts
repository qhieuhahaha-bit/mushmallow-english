import { pinyin } from "pinyin-pro";
import { describe, expect, it } from "vitest";

import { FINALS, INITIALS } from "@/data/foundation/pinyin";
import { RADICAL_GROUPS } from "@/data/foundation/radicals";
import { SPELLING_RULES, TONE_RULES } from "@/data/foundation/rules";
import { STROKE_ORDER_RULES, STROKES } from "@/data/foundation/strokes";
import { TONES } from "@/data/foundation/tones";
import type { Sample } from "@/types/content";

const sounds = [...INITIALS, ...FINALS].flatMap((g) => g.sounds);
const radicals = RADICAL_GROUPS.flatMap((g) => g.radicals);
const compact = (s: string) => s.toLowerCase().replace(/\s/g, "");

describe("foundation data", () => {
  it("gives every single character a reading found in an independent dictionary", () => {
    const samples: Pick<Sample, "hanzi" | "pinyin">[] = [
      ...sounds.map((s) => s.sample),
      ...TONES.map((t) => t.sample),
      ...STROKES.map((s) => ({ hanzi: s.nameZh, pinyin: s.pinyin })),
      ...radicals.flatMap((r) => r.examples),
      ...radicals.filter((r) => !r.componentOnly),
      ...SPELLING_RULES.flatMap((r) => r.cases.flatMap((c) => c.examples)),
    ];
    const wrong = samples.filter((s) => !pinyin(s.hanzi, { multiple: true, type: "array" }).includes(s.pinyin));
    expect(wrong).toEqual([]);
  });

  it("writes tone changes of 一 and 不 the way they are spoken", () => {
    // The library reads 上 and 里 with full tones; the official sample papers print them neutral after a noun.
    const neutral = (s: string) => s.replace(/shàng$/, "shang").replace(/lǐ$/, "li");
    const wrong = TONE_RULES.flatMap((r) => r.cases.flatMap((c) => c.examples)).filter(
      (s) => neutral(compact(pinyin(s.hanzi, { toneSandhi: true }))) !== compact(s.pinyin),
    );
    expect(wrong).toEqual([]);
  });

  it("covers 21 initials and uses each symbol once", () => {
    expect(INITIALS.flatMap((g) => g.sounds)).toHaveLength(21);
    expect(new Set(sounds.map((s) => s.symbol)).size).toBe(sounds.length);
  });

  it("has 8 strokes, and 30 to 50 distinct radicals with three examples each", () => {
    expect(STROKES).toHaveLength(8);
    expect(STROKE_ORDER_RULES.length).toBeGreaterThan(0);
    expect(new Set(radicals.map((r) => r.hanzi)).size).toBe(radicals.length);
    expect(radicals.length).toBeGreaterThanOrEqual(30);
    expect(radicals.length).toBeLessThanOrEqual(50);
    expect(radicals.filter((r) => r.examples.length !== 3)).toEqual([]);
  });
});
