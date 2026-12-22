"use server";

import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { PROGRAMME_DAYS, STEP_IDS } from "./roadmap-core";
import { getDueCards, type DueCards } from "./vocab";

const input = z.object({
  day: z.number().int().min(1).max(PROGRAMME_DAYS),
  seconds: z.number().int().min(0).max(900).default(0),
  step: z.enum(STEP_IDS).optional(),
  done: z.boolean().default(true),
  complete: z.boolean().default(false),
});

/** Saves study time, a ticked step or a finished day. False when nothing was saved. */
export async function logRoadmapDay(raw: z.input<typeof input>): Promise<boolean> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return false;
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return false;
  const { day, seconds, step, done, complete } = parsed.data;
  const { error } = await supabase.rpc("log_roadmap_day", {
    p_day: day,
    p_seconds: seconds,
    p_step: step ?? null,
    p_done: done,
    p_complete: complete,
  });
  return !error;
}

/** Cards due now, for the five-minute review at the start of a day. */
export async function loadDueCards(): Promise<DueCards | null> {
  return getDueCards(20);
}
