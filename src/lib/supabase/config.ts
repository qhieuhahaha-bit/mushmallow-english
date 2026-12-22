/**
 * Public Supabase settings. Both values are safe to ship to the browser:
 * the publishable key only grants what Row Level Security allows. The
 * secret / service role key is never read or stored here.
 *
 * There is no default project: this site has its own database, separate from
 * Mushmallow English. Until NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or _ANON_KEY) are set, the site runs
 * without accounts. Malformed values count as not set.
 */
export interface SupabaseConfig {
  url: string;
  key: string;
}

const URL_PATTERN = /^(https:\/\/[a-z0-9-]+\.supabase\.co|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)\/?$/;
const KEY_PATTERN = /^(sb_publishable_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9._-]+)$/;

/** Mushmallow English's own project. The two sites must not share learner data, even if they share a Vercel project. */
const OTHER_SITE = "https://znwqdarwgyenevkueqev.supabase.co";

/** Exported for tests. Returns the settings only when both values look valid. */
export function resolveSupabaseConfig(url: string | undefined, key: string | undefined): SupabaseConfig | null {
  const u = url?.trim();
  const k = key?.trim();
  if (u?.startsWith(OTHER_SITE)) return null;
  if (u && k && URL_PATTERN.test(u) && KEY_PATTERN.test(k)) return { url: u.replace(/\/$/, ""), key: k };
  return null;
}

export function getSupabaseConfig(): SupabaseConfig | null {
  // Referenced literally so Next.js can inline them into the browser bundle.
  return resolveSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function isAuthConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
