/**
 * Public Supabase settings. Both values are safe to ship to the browser:
 * the publishable key only grants what Row Level Security allows. The
 * secret / service role key is never read or stored here.
 *
 * The site's own project is the default, so deployments work without any
 * environment variables. NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or _ANON_KEY) override it, for example
 * to point tests at another server; "off" as the URL runs without accounts.
 * Malformed overrides are ignored.
 */
export interface SupabaseConfig {
  url: string;
  key: string;
}

export const DEFAULT_SUPABASE_CONFIG: SupabaseConfig = {
  url: "https://mtlrbewcmfprtmglywlt.supabase.co",
  key: "sb_publishable_AlkxDuryN3vYcRQkb9m2lw_-zegjYXr",
};

const URL_PATTERN = /^(https:\/\/[a-z0-9-]+\.supabase\.co|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)\/?$/;
const KEY_PATTERN = /^(sb_publishable_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9._-]+)$/;

/** Mushmallow English's own project. The two sites must not share learner data, even if they share a Vercel project. */
const OTHER_SITE = "https://znwqdarwgyenevkueqev.supabase.co";

/** Exported for tests. Returns the override only when both values look valid. */
export function resolveSupabaseConfig(url: string | undefined, key: string | undefined): SupabaseConfig | null {
  const u = url?.trim();
  const k = key?.trim();
  if (u === "off") return null;
  if (u?.startsWith(OTHER_SITE)) return DEFAULT_SUPABASE_CONFIG;
  if (u && k && URL_PATTERN.test(u) && KEY_PATTERN.test(k)) return { url: u.replace(/\/$/, ""), key: k };
  return DEFAULT_SUPABASE_CONFIG;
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
