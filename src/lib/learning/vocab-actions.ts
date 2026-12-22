"use server";

import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { CATEGORIES, type EntryDetails } from "./notebook-core";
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
  const { data: existing } = await s.supabase
    .from("notebook_entries")
    .select("id")
    .eq("user_id", s.user.id)
    .eq("item_id", id)
    .maybeSingle();
  if (existing) return { ok: true };
  const { error } = await s.supabase
    .from("notebook_entries")
    .insert({ user_id: s.user.id, item_id: id, category: ref.data.type === "collocation" ? "collocation" : "vocabulary" });
  // 23505: another tab saved the same word a moment ago.
  if (error && error.code !== "23505") return ERROR;
  // A saved word goes on the review schedule at once.
  await s.supabase.from("srs_cards").upsert({ user_id: s.user.id, item_id: id }, { onConflict: "user_id,item_id", ignoreDuplicates: true });
  return { ok: true };
}

const entryId = z.uuid();

export async function removeFromNotebook(id: string): Promise<NotebookResult> {
  if (!entryId.safeParse(id).success) return ERROR;
  const s = await session();
  if (!s) return GUEST;
  const { error } = await s.supabase.from("notebook_entries").delete().eq("id", id).eq("user_id", s.user.id);
  return error ? ERROR : { ok: true };
}

/* ------------------------------ Entries of the learner's own ----------------------------- */

const short = (max: number) => z.string().trim().max(max);
const detailsInput = z.object({
  ipa: short(150).optional(),
  meaningVi: short(1200).optional(),
  better: short(1200).optional(),
  example: short(800).optional(),
  usageVi: short(1200).optional(),
  topic: short(100).optional(),
  cefr: short(4).optional(),
  fromAi: z.boolean().optional(),
}) satisfies z.ZodType<EntryDetails>;
const entryInput = z.object({
  text: short(500).min(1),
  note: short(2000).default(""),
  category: z.enum(CATEGORIES),
  tags: z.array(short(30).min(1)).max(10).default([]),
  details: detailsInput.default({}),
});
export type EntryInput = z.input<typeof entryInput>;

/** Adds an entry the learner wrote, or one offered by a correction. The same text is saved once per category. */
export async function addNotebookEntry(raw: EntryInput): Promise<NotebookResult> {
  const parsed = entryInput.safeParse(raw);
  if (!parsed.success) return { ...ERROR, message: "Nội dung chưa hợp lệ: mục cần có nội dung và không quá 500 ký tự." };
  const s = await session();
  if (!s) return GUEST;
  const { text, note, category, tags, details } = parsed.data;
  const { data: same } = await s.supabase
    .from("notebook_entries")
    .select("id")
    .eq("user_id", s.user.id)
    .eq("category", category)
    .eq("custom_text", text)
    .limit(1);
  if (same?.length) return { ok: true };
  const { error } = await s.supabase.from("notebook_entries").insert({
    user_id: s.user.id,
    custom_text: text,
    note: note || null,
    category,
    tags,
    details,
    due: new Date().toISOString(),
  });
  return error ? ERROR : { ok: true };
}

const entryPatch = z.object({
  id: z.uuid(),
  text: short(500).min(1).optional(),
  note: short(2000).optional(),
  category: z.enum(CATEGORIES).optional(),
  tags: z.array(short(30).min(1)).max(10).optional(),
  details: detailsInput.optional(),
});

export async function editNotebookEntry(raw: z.input<typeof entryPatch>): Promise<NotebookResult> {
  const parsed = entryPatch.safeParse(raw);
  if (!parsed.success) return ERROR;
  const s = await session();
  if (!s) return GUEST;
  const { id, text, note, ...rest } = parsed.data;
  const { data, error } = await s.supabase
    .from("notebook_entries")
    .update({ ...rest, ...(text !== undefined && { custom_text: text }), ...(note !== undefined && { note: note || null }) })
    .eq("id", id)
    .eq("user_id", s.user.id)
    .select("id");
  return error || !data?.length ? ERROR : { ok: true };
}

/** A learned entry stops coming back for review until it is unmarked. */
export async function setEntryLearned(id: string, learned: boolean): Promise<NotebookResult> {
  if (!entryId.safeParse(id).success) return ERROR;
  const s = await session();
  if (!s) return GUEST;
  const { error } = await s.supabase
    .from("notebook_entries")
    .update({ learned_at: learned ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("user_id", s.user.id);
  return error ? ERROR : { ok: true };
}

/** Rates an entry of the learner's own, on the same schedule as library words. */
export async function reviewEntry(id: string, rating: SrsRating): Promise<ReviewResult> {
  if (!entryId.safeParse(id).success || ![1, 2, 3, 4].includes(rating)) return ERROR;
  const s = await session();
  if (!s) return GUEST;
  const { data } = await s.supabase
    .from("notebook_entries")
    .select("srs")
    .eq("id", id)
    .eq("user_id", s.user.id)
    .maybeSingle<{ srs: SrsCardRow | null }>();
  if (!data) return MISSING;
  const { stateBefore: _ignored, ...next } = schedule(data.srs, rating);
  void _ignored;
  const { error } = await s.supabase.from("notebook_entries").update({ srs: next, due: next.due }).eq("id", id).eq("user_id", s.user.id);
  return error ? ERROR : { ok: true, due: next.due, next: formatInterval(next.due) };
}
