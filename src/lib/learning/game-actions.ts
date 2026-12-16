"use server";

import { z } from "zod";

import { GAMES } from "@/lib/games/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const input = z.object({
  game: z.enum(GAMES.map((g) => g.slug) as [string, ...string[]]),
  source: z.string().max(60),
  correct: z.number().int().min(0).max(100),
  total: z.number().int().min(0).max(100),
  durationS: z.number().int().min(0).max(7200).optional(),
});

export type GameResult =
  | {
      ok: true;
      saved: boolean;
      xp: number;
      accuracy: number;
      xpTotal?: number;
      level?: number;
      leveledUp?: boolean;
      streak?: number;
      levelProgress?: number;
      levelSize?: number;
      dayCapReached?: boolean;
    }
  | { ok: false; message: string };

/** Ends a game: the database works out the XP, level and streak (finish_game), not the browser. */
export async function finishGame(raw: z.input<typeof input>): Promise<GameResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Kết quả trò chơi không hợp lệ." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Chưa kết nối máy chủ nên chưa tính được XP." };

  const { game, source, correct, total, durationS } = parsed.data;
  const { data, error } = await supabase.rpc("finish_game", {
    p_game: game,
    p_source: source,
    p_correct: correct,
    p_total: total,
    p_duration_s: durationS ?? null,
  });
  if (error || !data) return { ok: false, message: "Không tính được XP lúc này. Bạn vẫn xem được kết quả bên dưới." };
  const r = data as Record<string, number | boolean>;
  return {
    ok: true,
    saved: r.saved === true,
    xp: Number(r.xp),
    accuracy: Number(r.accuracy),
    xpTotal: r.xp_total == null ? undefined : Number(r.xp_total),
    level: r.level == null ? undefined : Number(r.level),
    leveledUp: r.leveled_up === true,
    streak: r.streak == null ? undefined : Number(r.streak),
    levelProgress: r.level_progress == null ? undefined : Number(r.level_progress),
    levelSize: r.level_size == null ? undefined : Number(r.level_size),
    dayCapReached: r.day_cap_reached === true,
  };
}
