import { NextResponse, type NextRequest } from "next/server";

import { searchDocs } from "@/lib/content/search-index";
import { search } from "@/lib/search-engine";

/** GET /api/search?q=... : words, lessons, texts and prompts, English or Vietnamese, with or without accents. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return NextResponse.json({ hits: [] });
  return NextResponse.json(
    { hits: search(searchDocs(), q) },
    { headers: { "Cache-Control": "public, max-age=60" } },
  );
}
