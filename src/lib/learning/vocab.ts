import "server-only";

import { getCurrentUser } from "@/lib/auth/dal";
import type { LexicalItem } from "@/lib/content/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { WordRef } from "./vocab-actions";

/** What a flashcard shows. Built from content JSON (topic decks) or from the database (due cards). */
export interface FlashcardItem {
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

export interface DueCards {
  cards: FlashcardItem[];
  dueCount: number;
  totalCards: number;
  nextDue: string | null;
}

/** Cards due now for the signed-in learner (null for guests). */
export async function getDueCards(limit = 30): Promise<DueCards | null> {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const now = new Date().toISOString();

  const [due, dueCount, total, upcoming] = await Promise.all([
    supabase
      .from("srs_cards")
      .select(`due, lexical_items(${ITEM_COLUMNS})`)
      .eq("user_id", user.id)
      .lte("due", now)
      .order("due")
      .limit(limit),
    supabase.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", user.id).lte("due", now),
    supabase.from("srs_cards").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("srs_cards").select("due").eq("user_id", user.id).gt("due", now).order("due").limit(1),
  ]);

  const rows = (due.data ?? []) as unknown as { lexical_items: ItemRow | null }[];
  return {
    cards: rows.flatMap((r) => (r.lexical_items ? [fromRow(r.lexical_items)] : [])),
    dueCount: dueCount.count ?? 0,
    totalCards: total.count ?? 0,
    nextDue: (upcoming.data?.[0] as { due: string } | undefined)?.due ?? null,
  };
}

export interface NotebookEntry {
  id: string;
  note: string | null;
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
    .select(`id, note, created_at, lexical_items(${ITEM_COLUMNS})`)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(500);
  const rows = (data ?? []) as unknown as {
    id: string;
    note: string | null;
    created_at: string;
    lexical_items: ItemRow | null;
  }[];
  return rows.map((r) => ({
    id: r.id,
    note: r.note,
    createdAt: r.created_at,
    item: r.lexical_items ? fromRow(r.lexical_items) : null,
  }));
}
