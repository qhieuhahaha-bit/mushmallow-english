/**
 * Public Supabase settings. Both values are safe to ship to the browser:
 * the publishable key only grants what Row Level Security allows. The
 * secret / service role key is never read or stored here.
 *
 * The project's own values are the defaults, so deployments work without
 * any environment variables. NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or _ANON_KEY) override them, for
 * example to point tests at another server. Malformed overrides are ignored.
 */
export interface SupabaseConfig {
  url: string;
  key: string;
}

export const DEFAULT_SUPABASE_CONFIG: SupabaseConfig = {
  url: "https://znwqdarwgyenevkueqev.supabase.co",
  key: "sb_publishable_4PyETecIj1VfA6Q6oYEElw_tf7pfxUe",
};

const URL_PATTERN = /^(https:\/\/[a-z0-9-]+\.supabase\.co|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)\/?$/;
const KEY_PATTERN = /^(sb_publishable_[A-Za-z0-9_-]+|eyJ[A-Za-z0-9._-]+)$/;

/** Exported for tests. Returns the override only when both values look valid. */
export function resolveSupabaseConfig(url: string | undefined, key: string | undefined): SupabaseConfig | null {
  const u = url?.trim();
  const k = key?.trim();
  if (u === "off") return null; // explicit switch to run without accounts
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
