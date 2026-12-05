/**
 * Public Supabase settings. Both values are safe to ship to the browser:
 * the publishable (anon) key only grants what Row Level Security allows.
 * The service role / secret key is never read here.
 *
 * Returns null when Supabase has not been set up yet, so the app still
 * builds and runs for guests (sign-in is shown as unavailable).
 */
export interface SupabaseConfig {
  url: string;
  key: string;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  // Referenced literally so Next.js can inline them into the browser bundle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return { url, key };
}

export function isAuthConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
