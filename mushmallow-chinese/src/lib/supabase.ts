import type { SupabaseClient } from "@supabase/supabase-js";

import type { ProgressBackend, SavedProgress } from "@/lib/sync";

/**
 * The project of Mushmallow English, so one account works in both apps. Both values are public:
 * they only allow what Row Level Security allows. NEXT_PUBLIC_SUPABASE_URL=off turns accounts off.
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://znwqdarwgyenevkueqev.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_4PyETecIj1VfA6Q6oYEElw_tf7pfxUe";

export const ACCOUNTS_ENABLED = URL !== "off";

export const SESSION_KEY = "mushmallow-chinese:session";

/** Loaded on demand: learners without an account never download it. */
export async function createSupabase(): Promise<SupabaseClient> {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(URL, KEY, { auth: { storageKey: SESSION_KEY } });
}

const UNIQUE_VIOLATION = "23505";

/** Every request names the user, so a session that changed meanwhile finds no row instead of a wrong one. */
export function progressBackend(supabase: SupabaseClient, userId: string): ProgressBackend {
  const table = () => supabase.from("chinese_progress");
  return {
    async read() {
      const { data, error } = await table().select("data, revision").eq("user_id", userId).maybeSingle<SavedProgress>();
      if (error) throw error;
      return data;
    },
    async insert(data) {
      const { error } = await table().insert({ user_id: userId, data });
      if (error && error.code !== UNIQUE_VIOLATION) throw error;
      return !error;
    },
    async update(data, revision) {
      const { data: rows, error } = await table()
        .update({ data })
        .eq("user_id", userId)
        .eq("revision", revision)
        .select("revision");
      if (error) throw error;
      return rows.length > 0;
    },
  };
}
