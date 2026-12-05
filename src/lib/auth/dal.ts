import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Data Access Layer for the signed-in learner. Everything that needs "who is
 * this?" goes through here, so the check lives in one place.
 */
export interface CurrentUser {
  id: string;
  email: string | null;
  displayName: string | null;
  role: "student" | "editor" | "admin";
  track: "foundation" | "ielts" | null;
  grade: number | null;
  ieltsLevel: string | null;
  targetBand: number | null;
  dailyGoalMinutes: number;
  onboarded: boolean;
}

interface ProfileRow {
  display_name: string | null;
  role: CurrentUser["role"];
  track: CurrentUser["track"];
  grade: number | null;
  ielts_level: string | null;
  target_band: number | string | null;
  daily_goal_minutes: number;
  onboarded_at: string | null;
}

/** The signed-in learner, or null for guests. Deduplicated per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, role, track, grade, ielts_level, target_band, daily_goal_minutes, onboarded_at")
    .eq("id", claims.sub)
    .maybeSingle<ProfileRow>();

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    displayName: profile?.display_name ?? null,
    role: profile?.role ?? "student",
    track: profile?.track ?? null,
    grade: profile?.grade ?? null,
    ieltsLevel: profile?.ielts_level ?? null,
    targetBand: profile?.target_band == null ? null : Number(profile.target_band),
    dailyGoalMinutes: profile?.daily_goal_minutes ?? 20,
    onboarded: Boolean(profile?.onboarded_at),
  };
});

/** For pages and actions that must have a learner. */
export async function requireUser(next = "/dashboard"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Short name for greetings and the avatar. */
export function shortName(user: Pick<CurrentUser, "displayName" | "email">): string {
  if (user.displayName) return user.displayName;
  if (user.email) return user.email.split("@")[0];
  return "bạn";
}
