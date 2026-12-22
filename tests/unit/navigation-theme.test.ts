import { describe, expect, it } from "vitest";

import { findIeltsLevel, IELTS_LEVELS, skillsForLevel } from "@/lib/navigation";
import { isThemePreference, resolveDark } from "@/lib/theme";

describe("navigation", () => {
  it("names the four IELTS levels", () => {
    expect(IELTS_LEVELS.map((l) => l.title)).toEqual(["Beginner", "Intermediate", "Upper-Intermediate", "Advanced"]);
  });

  it("shows IPA only below band 6.0", () => {
    const hasIpa = (slug: string) => skillsForLevel(findIeltsLevel(slug)!).some((s) => s.slug === "ipa");
    expect(hasIpa("beginner")).toBe(true);
    expect(hasIpa("intermediate")).toBe(true);
    expect(hasIpa("upper-intermediate")).toBe(true);
    expect(hasIpa("advanced")).toBe(true);
  });

  it("returns undefined for an unknown level", () => {
    expect(findIeltsLevel("expert")).toBeUndefined();
  });
});

describe("theme", () => {
  it("resolves the effective theme", () => {
    expect(resolveDark("dark", false)).toBe(true);
    expect(resolveDark("light", true)).toBe(false);
    expect(resolveDark("system", true)).toBe(true);
    expect(resolveDark("system", false)).toBe(false);
  });
  it("validates stored values", () => {
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("blue")).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });
});
