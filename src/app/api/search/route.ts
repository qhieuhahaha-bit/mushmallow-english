import { NextResponse, type NextRequest } from "next/server";

import { SECTION_GROUP, wordListForUnit } from "@/lib/content/repository";
import { isGrade } from "@/lib/navigation";
import { toSearchHit, type SearchRow } from "@/lib/search-results";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** GET /api/search?q=... : lessons, words and topics, English or Vietnamese, with or without accents. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return NextResponse.json({ hits: [] });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ hits: [], error: "unavailable" }, { status: 503 });

  const { data, error } = await supabase.rpc("search_all", { q, scope: "all", max_results: 20 });
  if (error) return NextResponse.json({ hits: [], error: "failed" }, { status: 502 });

  const hasWordList = (base: string, section: string, topic: string) => {
    const grade = Number(/^\/foundation\/(\d+)$/.exec(base)?.[1]);
    const group = SECTION_GROUP[section];
    return isGrade(grade) && !!group && !!wordListForUnit(grade, group, topic);
  };
  const seen = new Set<string>();
  const hits = ((data ?? []) as SearchRow[]).flatMap((row) => {
    const hit = toSearchHit(row, hasWordList);
    if (!hit || seen.has(hit.id)) return [];
    seen.add(hit.id);
    return [hit];
  });
  return NextResponse.json({ hits }, { headers: { "Cache-Control": "private, max-age=60" } });
}
