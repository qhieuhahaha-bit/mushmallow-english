"use server";

import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { formatInterval, schedule, type SrsCardRow, type SrsRating } from "./srs";

const wordRef = z.object({
  program: z.enum(["foundation", "ielts"]),
  type: z.enum(["word", "collocation", "phrasal_verb", "idiom"]),
  headword: z.string().min(1).max(200),
  pos: z.string().min(1).max(40),
});
export type WordRef = z.infer<typeof wordRef>;

type Fail = { ok: false; reason: "guest" | "missing" | "error"; message: string };
const GUEST: Fail = { ok: false, reason: "guest", message: "Đăng nhập để lưu lịch ôn và sổ từ của bạn." };
const MISSING: Fail = { ok: false, reason: "missing", message: "Từ này chưa có trên máy chủ. Vui lòng thử lại sau." };
const ERROR: Fail = {
  ok: false,
  reason: "error",
  message: "Không lưu được lúc này. Bạn kiểm tra mạng rồi thử lại nhé.",
};

async function session() {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  return user && supabase ? { user, supabase } : null;
}

type Session = NonNullable<Awaited<ReturnType<typeof session>>>;

async function itemId(supabase: Session["supabase"], ref: WordRef): Promise<string | null> {
  const { data } = await supabase
    .from("lexical_items")
    .select("id")
    .eq("program", ref.program)
    .eq("type", ref.type)
    .eq("headword", ref.headword)
    .eq("pos", ref.pos)
    .maybeSingle<{ id: string }>();
  return data?.id ?? null;
}

const CARD_COLUMNS =
  "id, due, stability, difficulty, elapsed_days, scheduled_days, reps, lapses, learning_steps, state, last_review";

export type ReviewResult = { ok: true; due: string; next: string } | Fail;

/**
 * Rates a word from any flashcard deck. The card is created on its first
 * rating, so studying a topic's deck also puts its words on the review schedule.
 */
export async function reviewWord(input: WordRef, rating: SrsRating): Promise<ReviewResult> {
  const ref = wordRef.safeParse(input);
  if (!ref.success || ![1, 2, 3, 4].includes(rating)) return ERROR;
  const s = await session();
  if (!s) return GUEST;
  const id = await itemId(s.supabase, ref.data);
  if (!id) return MISSING;

  const { data: existing } = await s.supabase
    .from("srs_cards")
    .select(CARD_COLUMNS)
    .eq("user_id", s.user.id)
    .eq("item_id", id)
    .maybeSingle<SrsCardRow & { id: string }>();

  const { stateBefore, ...next } = schedule(existing ?? null, rating);
  const { data: card, error } = await s.supabase
    .from("srs_cards")
    .upsert({ user_id: s.user.id, item_id: id, ...next }, { onConflict: "user_id,item_id" })
    .select("id")
    .single<{ id: string }>();
  if (error || !card) return ERROR;

  await s.supabase.from("review_logs").insert({
    user_id: s.user.id,
    card_id: card.id,
    rating,
    state_before: stateBefore,
    elapsed_days: next.elapsed_days,
  });
  return { ok: true, due: next.due, next: formatInterval(next.due) };
}

export type NotebookResult = { ok: true } | Fail;

export async function saveToNotebook(input: WordRef): Promise<NotebookResult> {
  const ref = wordRef.safeParse(input);
  if (!ref.success) return ERROR;
  const s = await session();
  if (!s) return GUEST;
  const id = await itemId(s.supabase, ref.data);
  if (!id) return MISSING;
  const { error } = await s.supabase
    .from("notebook_entries")
    .upsert({ user_id: s.user.id, item_id: id }, { onConflict: "user_id,item_id", ignoreDuplicates: true });
  return error ? ERROR : { ok: true };
}

const entryId = z.uuid();

export async function removeFromNotebook(id: string): Promise<NotebookResult> {
  if (!entryId.safeParse(id).success) return ERROR;
  const s = await session();
  if (!s) return GUEST;
  const { error } = await s.supabase.from("notebook_entries").delete().eq("id", id).eq("user_id", s.user.id);
  return error ? ERROR : { ok: true };
}

const noteInput = z.object({ id: z.uuid(), note: z.string().max(2000) });

export async function updateNotebookNote(id: string, note: string): Promise<NotebookResult> {
  const parsed = noteInput.safeParse({ id, note });
  if (!parsed.success) return ERROR;
  const s = await session();
  if (!s) return GUEST;
  const { error } = await s.supabase
    .from("notebook_entries")
    .update({ note: parsed.data.note.trim() || null })
    .eq("id", id)
    .eq("user_id", s.user.id);
  return error ? ERROR : { ok: true };
}
