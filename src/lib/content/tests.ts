import "server-only";

import { getBundle } from "./repository";
import { programOfLevel, testSkill, type TestType } from "./schema";

export const TEST_TYPE_LABEL: Record<TestType, string> = {
  midterm_1: "Giữa kì 1",
  final_1: "Cuối kì 1",
  midterm_2: "Giữa kì 2",
  final_2: "Cuối kì 2",
  comprehensive: "Tổng quát",
  ielts_listening: "Listening",
  ielts_reading: "Reading",
  ielts_mock: "Mini mock",
};

function withParts<T extends { parts: string[] }>(t: T) {
  const { exercises } = getBundle();
  const partFiles = t.parts.map((slug) => exercises.find((e) => e.slug === slug)!);
  return { ...t, partFiles, questionCount: partFiles.reduce((n, e) => n + e.questions.length, 0) };
}

export function allTests() {
  return getBundle()
    .tests.slice()
    .sort((a, b) => a.position - b.position)
    .map(withParts);
}
export type LoadedTest = ReturnType<typeof allTests>[number];

export function findTest(slug: string): LoadedTest | null {
  return allTests().find((t) => t.slug === slug) ?? null;
}

export function ieltsTestList() {
  return allTests().filter((t) => programOfLevel(t.level) === "ielts");
}

/** Where a test is taken: single-skill IELTS tests also live under their skill page. */
export function testHref(t: { slug: string }) {
  return `/tests/${t.slug}`;
}

export { testSkill };
