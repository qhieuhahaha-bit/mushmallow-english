import "server-only";

import { getCurrentUser } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { Bands, MockSlugs } from "./mock-score";

type TestRow = { band_estimate: number | string | null; tests: { slug: string } | null };
type PromptRow = { overall: string | null; prompts: { slug: string } | null };

/** The signed-in learner's latest band for each part of a mock; null for guests. */
export async function getMockBands(mock: MockSlugs): Promise<Bands | null> {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  if (!user || !supabase) return null;
  const submissions = (table: "writing_submissions" | "speaking_submissions", slugs: readonly string[]) =>
    supabase
      .from(table)
      .select("overall:feedback->>overall, prompts!inner(slug)")
      .eq("user_id", user.id)
      .in("prompts.slug", [...slugs])
      .order("created_at", { ascending: false })
      .limit(60);
  const [tests, writing, speaking] = await Promise.all([
    supabase
      .from("attempts")
      .select("band_estimate, tests!inner(slug)")
      .eq("user_id", user.id)
      .in("tests.slug", [mock.listening, mock.reading])
      .not("band_estimate", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(60),
    submissions("writing_submissions", mock.writing),
    submissions("speaking_submissions", mock.speaking),
  ]);
  const bands: Bands = {};
  // Newest first, so the first band seen for a slug is the latest.
  const add = (slug: string | undefined, band: number | string | null) => {
    if (slug && band !== null && !(slug in bands)) bands[slug] = Number(band);
  };
  for (const r of (tests.data ?? []) as unknown as TestRow[]) add(r.tests?.slug, r.band_estimate);
  for (const r of [...(writing.data ?? []), ...(speaking.data ?? [])] as unknown as PromptRow[]) add(r.prompts?.slug, r.overall);
  return bands;
}
