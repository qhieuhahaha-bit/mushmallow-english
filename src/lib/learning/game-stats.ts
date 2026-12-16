import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface GameStats {
  xp: number;
  level: number;
  levelProgress: number;
  levelSize: number;
  streak: number;
  bestStreak: number;
  played: number;
  recent: { game: string; source: string | null; score: number; accuracy: number | null; xp: number; at: string }[];
}

const LEVEL_SIZE = 100;

/** The learner's XP, level, streak and last games; null for guests. */
export const getGameStats = cache(async (): Promise<GameStats | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const [stats, sessions, count] = await Promise.all([
    supabase
      .from("user_stats")
      .select("xp, level, streak_current, streak_best, last_active_date")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("game_sessions")
      .select("game_type, source, score, accuracy, xp_earned, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(6),
    supabase.from("game_sessions").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const s = stats.data;
  const xp = s?.xp ?? 0;
  // A streak counts only if the learner was active today or yesterday.
  const last = s?.last_active_date ? new Date(`${s.last_active_date}T00:00:00Z`).getTime() : null;
  const today = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" })).getTime();
  const alive = last !== null && today - last <= 86_400_000;
  return {
    xp,
    level: s?.level ?? 1,
    levelProgress: xp % LEVEL_SIZE,
    levelSize: LEVEL_SIZE,
    streak: alive ? (s?.streak_current ?? 0) : 0,
    bestStreak: s?.streak_best ?? 0,
    played: count.count ?? 0,
    recent: (sessions.data ?? []).map((r) => ({
      game: r.game_type,
      source: r.source,
      score: r.score,
      accuracy: r.accuracy == null ? null : Number(r.accuracy),
      xp: r.xp_earned,
      at: r.created_at,
    })),
  };
});
