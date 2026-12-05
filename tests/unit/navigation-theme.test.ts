import { describe, expect, it } from "vitest";

import { findIeltsLevel, GRADES, gradeStage, IELTS_LEVELS, isGrade, skillsForLevel } from "@/lib/navigation";
import { isThemePreference, resolveDark } from "@/lib/theme";

describe("navigation", () => {
  it("covers grades 6 to 12 split into THCS and THPT", () => {
    expect(GRADES).toEqual([6, 7, 8, 9, 10, 11, 12]);
    expect(gradeStage(9)).toBe("THCS");
    expect(gradeStage(10)).toBe("THPT");
    expect(isGrade(5)).toBe(false);
    expect(isGrade(13)).toBe(false);
  });

  it("names the four IELTS levels", () => {
    expect(IELTS_LEVELS.map((l) => l.title)).toEqual(["Beginner", "Intermediate", "Upper-Intermediate", "Advanced"]);
  });

  it("shows IPA only below band 6.0", () => {
    const hasIpa = (slug: string) => skillsForLevel(findIeltsLevel(slug)!).some((s) => s.slug === "ipa");
    expect(hasIpa("beginner")).toBe(true);
    expect(hasIpa("intermediate")).toBe(true);
    expect(hasIpa("upper-intermediate")).toBe(false);
    expect(hasIpa("advanced")).toBe(false);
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
