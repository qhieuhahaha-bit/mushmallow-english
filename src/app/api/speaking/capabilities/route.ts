import { NextResponse } from "next/server";

import { aiConfigured } from "@/lib/ai/provider";
import { getCurrentUser } from "@/lib/auth/dal";
import { speechConfigured } from "@/lib/speaking/azure";

/** What the Speaking Studio can really do here, so the page never offers a feature that would fail. */
export async function GET() {
  const signedIn = (await getCurrentUser()) !== null;
  return NextResponse.json(
    { signedIn, ai: aiConfigured(), stt: signedIn && speechConfigured() },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
