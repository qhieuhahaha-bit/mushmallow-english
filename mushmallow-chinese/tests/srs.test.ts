import { describe, expect, it } from "vitest";

import { describeInterval, dueCards, reviewCard } from "@/lib/srs";
import type { SrsCard, SrsRating } from "@/types/progress";

const TODAY = "2026-12-22";
const card = (change: Partial<SrsCard> = {}): SrsCard => ({
  wordId: "hsk1-a",
  ease: 2.5,
  intervalDays: 0,
  repetitions: 0,
  lapses: 0,
  due: TODAY,
  lastReviewed: null,
  ...change,
});
const days = (from: SrsCard) =>
  (["again", "hard", "good", "easy"] as SrsRating[]).map((rating) => reviewCard(from, rating, TODAY).intervalDays);

describe("reviewCard", () => {
  it("spreads a new card by how well it was known", () => expect(days(card())).toEqual([0, 1, 2, 4]));

  it("always waits longer for a better rating, even at the lowest ease", () => {
    for (const ease of [1.3, 2.5, 3]) {
      for (const intervalDays of [1, 2, 3, 10, 100]) {
        const [again, hard, good, easy] = days(card({ ease, intervalDays, repetitions: 2 })) as [
          number,
          number,
          number,
          number,
        ];
        expect(again).toBe(0);
        expect(hard).toBeGreaterThan(intervalDays);
        expect(good).toBeGreaterThan(hard);
        expect(easy).toBeGreaterThan(good);
      }
    }
  });

  it("restarts a forgotten card, counts the lapse and keeps it due today", () => {
    const after = reviewCard(card({ intervalDays: 30, repetitions: 5 }), "again", TODAY);
    expect(after).toMatchObject({ intervalDays: 0, repetitions: 0, lapses: 1, due: TODAY, ease: 2.3 });
    expect(reviewCard(after, "again", TODAY).lapses).toBe(1);
  });

  it("never drops below ease 1.3 or waits more than a year", () => {
    expect(reviewCard(card({ ease: 1.3 }), "again", TODAY).ease).toBe(1.3);
    expect(reviewCard(card({ intervalDays: 300, repetitions: 9 }), "easy", TODAY).due).toBe("2027-12-22");
  });
});

it("lists only due cards, longest overdue first", () => {
  const cards = Object.fromEntries(
    ["2026-12-23", TODAY, "2026-12-01"].map((due, i) => [`w${i}`, card({ wordId: `w${i}`, due })]),
  );
  expect(dueCards(cards, TODAY).map((c) => c.wordId)).toEqual(["w2", "w1"]);
});

it("describes intervals", () =>
  expect([0, 1, 29, 45, 359, 365].map(describeInterval)).toEqual([
    "Hôm nay",
    "1 ngày",
    "29 ngày",
    "2 tháng",
    "12 tháng",
    "1 năm",
  ]));
