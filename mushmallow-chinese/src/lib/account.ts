import { useSyncExternalStore } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

import { progressStore } from "@/lib/progress";
import { ACCOUNTS_ENABLED, createSupabase, progressBackend, SESSION_KEY } from "@/lib/supabase";
import { ownerStore, switchOwner, syncProgress } from "@/lib/sync";

export type Account =
  /** Not known yet whether someone is signed in. */
  | { status: "loading" }
  | { status: "guest" }
  | {
      status: "signed-in";
      userId: string;
      email: string;
      sync: "running" | "done" | "failed";
      syncedAt: number | null;
    };

const LOADING: Account = { status: "loading" };
const GUEST: Account = { status: "guest" };

let account: Account = LOADING;
const listeners = new Set<() => void>();

function setAccount(next: Account) {
  account = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useAccount = () =>
  useSyncExternalStore(
    subscribe,
    () => account,
    () => LOADING,
  );

let client: Promise<SupabaseClient> | null = null;

/** Connect once per page load. The callback of supabase-js must not wait for other requests, hence `void`. */
function connect(): Promise<SupabaseClient> {
  client ??= createSupabase().then((supabase) => {
    supabase.auth.onAuthStateChange((_, session) => {
      if (!session) return setAccount(GUEST);
      const { id, email = "" } = session.user;
      // Also fires when the token is refreshed.
      if (account.status === "signed-in" && account.userId === id) return;
      setAccount({ status: "signed-in", userId: id, email, sync: "running", syncedAt: null });
      setTimeout(() => void syncNow());
    });
    return supabase;
  });
  // A failed download may be tried again.
  client.catch(() => (client = null));
  return client;
}

/* ---------------------------------- Sync ---------------------------------- */

const SAVE_DELAY_MS = 3_000;
const RETRY_DELAY_MS = 60_000;

let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | undefined;

function syncLater(delay: number) {
  clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), delay);
}

async function syncOnce() {
  if (account.status !== "signed-in" || !client) return;
  const { userId } = account;
  const report = (change: Partial<Extract<Account, { status: "signed-in" }>>) => {
    if (account.status === "signed-in" && account.userId === userId) setAccount({ ...account, ...change });
  };
  report({ sync: "running" });
  try {
    switchOwner(userId);
    await syncProgress(progressBackend(await client, userId), userId);
    report({ sync: "done", syncedAt: Date.now() });
  } catch {
    report({ sync: "failed" });
    syncLater(RETRY_DELAY_MS);
  }
}

/** One at a time; a request made while syncing leads to one more round. */
export function syncNow(): Promise<void> {
  clearTimeout(timer);
  if (running) {
    again = true;
    return running;
  }
  running = syncOnce().finally(() => {
    running = null;
    if (again) {
      again = false;
      void syncNow();
    }
  });
  return running;
}

/** Keep the account up to date while the app is open. Returns a function that stops it. */
export function startSync(): () => void {
  if (!ACCOUNTS_ENABLED) {
    setAccount(GUEST);
    return () => {};
  }
  const connectIfSignedIn = () => {
    let known = false;
    try {
      known = localStorage.getItem(SESSION_KEY) !== null;
    } catch {
      /* storage blocked: nobody can stay signed in */
    }
    // Links in confirmation emails carry the session, or what went wrong, after the #.
    if (known || /access_token=/.test(location.hash)) connect().catch(() => {});
    else if (!client) setAccount(GUEST);
  };
  const onStorage = (event: StorageEvent) => event.key === SESSION_KEY && connectIfSignedIn();
  // Coming back brings in what other devices saved; leaving saves what is still waiting.
  const refresh = () => void syncNow();

  connectIfSignedIn();
  const stop = [
    progressStore.subscribe(() => syncLater(SAVE_DELAY_MS)),
    ownerStore.subscribe(() => {}),
    () => window.removeEventListener("storage", onStorage),
    () => window.removeEventListener("online", refresh),
    () => document.removeEventListener("visibilitychange", refresh),
  ];
  window.addEventListener("storage", onStorage);
  window.addEventListener("online", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    clearTimeout(timer);
    stop.forEach((end) => end());
  };
}

/* ------------------------------ Sign in / out ------------------------------ */

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Email hoặc mật khẩu chưa đúng.",
  email_not_confirmed: "Email này chưa được xác nhận. Mở thư xác nhận (xem cả mục Spam) rồi thử lại.",
  user_already_exists: "Email này đã có tài khoản. Bạn hãy đăng nhập.",
  email_exists: "Email này đã có tài khoản. Bạn hãy đăng nhập.",
  email_address_invalid: "Email chưa đúng định dạng.",
  weak_password: "Mật khẩu quá yếu. Dùng ít nhất 8 ký tự, có cả chữ và số.",
  over_email_send_rate_limit: "Hệ thống vừa gửi quá nhiều thư. Đợi vài phút rồi thử lại.",
  over_request_rate_limit: "Bạn thử quá nhanh. Đợi một lát rồi thử lại.",
  signup_disabled: "Hiện chưa mở đăng ký tài khoản mới.",
};
const FALLBACK = "Chưa kết nối được. Kiểm tra mạng rồi thử lại.";

const describe = (error: { code?: string }) => MESSAGES[error.code ?? ""] ?? FALLBACK;

/** Returns what went wrong, or null. */
export async function signIn(email: string, password: string): Promise<string | null> {
  try {
    const { error } = await (await connect()).auth.signInWithPassword({ email, password });
    return error && describe(error);
  } catch {
    return FALLBACK;
  }
}

export async function signUp(email: string, password: string): Promise<{ error: string | null; confirm: boolean }> {
  try {
    const { data, error } = await (
      await connect()
    ).auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/tai-khoan` },
    });
    return { error: error && describe(error), confirm: !data.session };
  } catch {
    return { error: FALLBACK, confirm: false };
  }
}

/** Signs out here only. Progress stays on this device. */
export async function signOut(): Promise<void> {
  await syncNow();
  await (await connect()).auth.signOut({ scope: "local" });
}
