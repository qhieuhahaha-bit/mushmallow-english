import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/dal";
import type { LexicalItem } from "@/lib/content/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { CATEGORY_LABEL, type EntryDetails, type NotebookCategory } from "./notebook-core";
import type { SrsCardRow } from "./srs";
import type { WordRef } from "./vocab-actions";

/** What a flashcard shows. Built from content JSON (topic decks) or from the database (due cards). */
export interface FlashcardItem {
  /** Set for cards the learner wrote in the notebook: reviews are saved on that entry. */
  entryId?: string;
  ref: WordRef;
  ipa: string | null;
  meaningVi: string;
  definitionEn: string | null;
  example: { en: string; vi: string } | null;
}

export function flashcardFromItem(item: LexicalItem, program: WordRef["program"]): FlashcardItem {
  return {
    ref: { program, type: item.type, headword: item.headword, pos: item.pos },
    ipa: item.ipa.uk ?? null,
    meaningVi: item.meaningVi,
    definitionEn: item.definitionEn ?? null,
    example: item.examples[0] ? { en: item.examples[0].en, vi: item.examples[0].vi } : null,
  };
}

type ItemRow = {
  program: WordRef["program"];
  type: WordRef["type"];
  headword: string;
  pos: string;
  ipa_uk: string | null;
  meaning_vi: string;
  definition_en: string | null;
  lexical_examples: { en: string; vi: string; position: number }[];
};

const ITEM_COLUMNS =
  "program, type, headword, pos, ipa_uk, meaning_vi, definition_en, lexical_examples(en, vi, position)";

function fromRow(row: ItemRow): FlashcardItem {
  const example = [...(row.lexical_examples ?? [])].sort((a, b) => a.position - b.position)[0];
  return {
    ref: { program: row.program, type: row.type, headword: row.headword, pos: row.pos },
    ipa: row.ipa_uk,
    meaningVi: row.meaning_vi,
    definitionEn: row.definition_en,
    example: example ? { en: example.en, vi: example.vi } : null,
  };
}

/* ------------------------------ Own notebook entries ----------------------------- */

type EntryRow = {
  id: string;
  category: NotebookCategory;
  custom_text: string | null;
  note: string | null;
  tags: string[];
  details: EntryDetails | null;
  learned_at: string | null;
  due: string | null;
  srs: SrsCardRow | null;
  created_at: string;
  lexical_items?: ItemRow | null;
};

function cardFromEntry(r: EntryRow): FlashcardItem {
  const d = r.details ?? {};
  return {
    entryId: r.id,
    ref: { program: "ielts", type: "idiom", headword: r.custom_text ?? "", pos: CATEGORY_LABEL[r.category] },
    ipa: d.ipa || null,
    meaningVi: d.meaningVi || r.note || "Bạn chưa ghi nghĩa hoặc cách sửa cho mục này.",
    definitionEn: d.better || null,
    example: d.example ? { en: d.example, vi: d.meaningVi && r.note ? r.note : "" } : null,
  };
}

/** Library words marked as learned leave the review queue. */
async function learnedItemIds(supabase: Client, userId: string): Promise<string[]> {
  const { data } = await supabase
    .from("notebook_entries")
    .select("item_id")
    .eq("user_id", userId)
    .not("learned_at", "is", null)
    .not("item_id", "is", null)
    .limit(1000);
  return ((data ?? []) as { item_id: string }[]).map((r) => r.item_id);
}

type Client = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

export interface ReviewCard {
  item: FlashcardItem;
  due: string;
  srs: Pick<SrsCardRow, "state" | "stability" | "difficulty" | "lapses" | "reps">;
}

/** Every card on the learner's review schedule, soonest first; null for guests. */
export const getReviewCards = cache(async (): Promise<ReviewCard[] | null> => {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const [cards, entries, learned] = await Promise.all([
    supabase
      .from("srs_cards")
      .select(`item_id, due, state, stability, difficulty, lapses, reps, lexical_items(${ITEM_COLUMNS})`)
      .eq("user_id", user.id)
      .order("due")
      .limit(1000),
    supabase
      .from("notebook_entries")
      .select("id, category, custom_text, note, tags, details, learned_at, due, srs, created_at")
      .eq("user_id", user.id)
      .is("item_id", null)
      .is("learned_at", null)
      .not("due", "is", null)
      .order("due")
      .limit(500),
    learnedItemIds(supabase, user.id),
  ]);
  const skip = new Set(learned);
  const NEW = { state: 0, stability: 0, difficulty: 0, lapses: 0, reps: 0 };
  type CardRow = ReviewCard["srs"] & { item_id: string; due: string; lexical_items: ItemRow | null };
  return [
    ...((cards.data ?? []) as unknown as CardRow[]).flatMap((r) =>
      r.lexical_items && !skip.has(r.item_id)
        ? [{ item: fromRow(r.lexical_items), due: r.due, srs: { state: r.state, stability: r.stability, difficulty: r.difficulty, lapses: r.lapses, reps: r.reps } }]
        : [],
    ),
    ...((entries.data ?? []) as unknown as EntryRow[]).map((r) => ({ item: cardFromEntry(r), due: r.due!, srs: r.srs ?? NEW })),
  ].sort((a, b) => a.due.localeCompare(b.due));
});

export interface DueCards {
  cards: FlashcardItem[];
  dueCount: number;
  totalCards: number;
  nextDue: string | null;
}

/** Cards due now for the signed-in learner (null for guests). */
export async function getDueCards(limit = 30): Promise<DueCards | null> {
  const all = await getReviewCards();
  if (!all) return null;
  const now = Date.now();
  const due = all.filter((c) => new Date(c.due).getTime() <= now);
  return {
    cards: due.slice(0, limit).map((c) => c.item),
    dueCount: due.length,
    totalCards: all.length,
    nextDue: all.find((c) => new Date(c.due).getTime() > now)?.due ?? null,
  };
}

export interface NotebookEntry {
  id: string;
  category: NotebookCategory;
  /** The learner's own text; null when the entry is a word from the library. */
  text: string | null;
  note: string | null;
  tags: string[];
  details: EntryDetails;
  learned: boolean;
  createdAt: string;
  item: FlashcardItem | null;
}

/** The signed-in learner's notebook, newest first (null for guests). */
export async function getNotebook(): Promise<NotebookEntry[] | null> {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const { data } = await supabase
    .from("notebook_entries")
    .select(`id, category, custom_text, note, tags, details, learned_at, due, srs, created_at, lexical_items(${ITEM_COLUMNS})`)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1000);
  return ((data ?? []) as unknown as EntryRow[]).map((r) => ({
    id: r.id,
    category: r.category,
    text: r.custom_text,
    note: r.note,
    tags: r.tags ?? [],
    details: r.details ?? {},
    learned: r.learned_at !== null,
    createdAt: r.created_at,
    item: r.lexical_items ? fromRow(r.lexical_items) : null,
  }));
}
