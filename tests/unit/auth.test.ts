import { describe, expect, it } from "vitest";

import { decideRoute, isProtectedPath, safeNextPath } from "@/lib/auth/routes";
import { authErrorMessage } from "@/lib/auth/messages";
import { profileSchema, signUpSchema, toProfileRow } from "@/lib/auth/schemas";

describe("route protection", () => {
  it("protects personal pages only", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/notebook/abc")).toBe(true);
    expect(isProtectedPath("/ielts/beginner")).toBe(false);
    expect(isProtectedPath("/dashboards")).toBe(false);
    expect(isProtectedPath("/")).toBe(false);
  });

  it("sends guests to login and remembers where they were going", () => {
    expect(decideRoute("/review", "?deck=1", false)).toEqual({
      action: "redirect",
      to: "/login?next=%2Freview%3Fdeck%3D1",
    });
    expect(decideRoute("/ielts/beginner", "", false)).toEqual({ action: "allow" });
  });

  it("sends signed-in people away from login", () => {
    expect(decideRoute("/login", "?next=/notebook", true)).toEqual({ action: "redirect", to: "/notebook" });
    expect(decideRoute("/signup", "", true)).toEqual({ action: "redirect", to: "/dashboard" });
    expect(decideRoute("/dashboard", "", true)).toEqual({ action: "allow" });
  });

  it("never redirects to another site", () => {
    expect(safeNextPath("https://evil.example")).toBe("/dashboard");
    expect(safeNextPath("//evil.example/x")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.example")).toBe("/dashboard");
    expect(safeNextPath("javascript:alert(1)")).toBe("/dashboard");
    expect(safeNextPath("/ielts/beginner?tab=ipa#x")).toBe("/ielts/beginner?tab=ipa#x");
    expect(safeNextPath(null, "/")).toBe("/");
  });
});

describe("sign-up form", () => {
  it("requires matching passwords of 8+ characters", () => {
    const short = signUpSchema.safeParse({ email: "a@b.vn", password: "1234", confirmPassword: "1234" });
    expect(short.success).toBe(false);
    const mismatch = signUpSchema.safeParse({ email: "a@b.vn", password: "12345678", confirmPassword: "12345679" });
    expect(mismatch.success).toBe(false);
    const ok = signUpSchema.safeParse({
      email: " An@B.vn ",
      password: "12345678",
      confirmPassword: "12345678",
      displayName: "",
    });
    expect(ok.success && ok.data.email).toBe("an@b.vn");
    expect(ok.success && ok.data.displayName).toBeUndefined();
  });
});

describe("profile form", () => {
  it("needs a level and target band for IELTS", () => {
    const r = profileSchema.safeParse({ track: "ielts", dailyGoalMinutes: "20" });
    expect(r.error?.issues.map((i) => i.path[0]).sort()).toEqual(["ieltsLevel", "targetBand"]);
  });

  it("rejects bands that are not whole or half", () => {
    const r = profileSchema.safeParse({
      track: "ielts",
      ieltsLevel: "beginner",
      targetBand: "6.3",
      dailyGoalMinutes: "20",
    });
    expect(r.success).toBe(false);
  });

  it("stores an IELTS profile", () => {
    const r = profileSchema.parse({
      ieltsLevel: "advanced",
      targetBand: "8",
      dailyGoalMinutes: "30",
      displayName: "  An  ",
    });
    expect(toProfileRow(r)).toEqual({
      display_name: "An",
      track: "ielts",
      grade: null,
      ielts_level: "advanced",
      target_band: 8,
      daily_goal_minutes: 30,
    });
  });
});

describe("auth error messages", () => {
  it("translates known codes and hides unknown details", () => {
    expect(authErrorMessage({ code: "invalid_credentials" })).toMatch(/mật khẩu chưa đúng/);
    expect(authErrorMessage({ code: "something_internal", message: "db exploded at 10.0.0.1" })).not.toMatch(/10\.0/);
  });
});

describe("supabase config", () => {
  it("uses this site's own project unless a valid override is given", async () => {
    const { resolveSupabaseConfig, DEFAULT_SUPABASE_CONFIG } = await import("@/lib/supabase/config");
    expect(resolveSupabaseConfig(undefined, undefined)).toEqual(DEFAULT_SUPABASE_CONFIG);
    expect(resolveSupabaseConfig("not a url", "sb_publishable_x")).toEqual(DEFAULT_SUPABASE_CONFIG);
    expect(resolveSupabaseConfig("https://abc.supabase.co/", "sb_secret_x")).toEqual(DEFAULT_SUPABASE_CONFIG);
    // The database of Mushmallow English is never used here.
    expect(resolveSupabaseConfig("https://znwqdarwgyenevkueqev.supabase.co", "sb_publishable_x")).toEqual(DEFAULT_SUPABASE_CONFIG);
    expect(resolveSupabaseConfig("http://127.0.0.1:54399", "sb_publishable_e2e")).toEqual({
      url: "http://127.0.0.1:54399",
      key: "sb_publishable_e2e",
    });
    expect(DEFAULT_SUPABASE_CONFIG.url).not.toContain("znwqdarwgyenevkueqev");
    expect(resolveSupabaseConfig("off", undefined)).toBeNull();
  });
});
