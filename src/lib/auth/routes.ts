/**
 * Which routes need a signed-in learner. Guests can browse lessons,
 * vocabulary and tests; personal pages (progress, notebook, review queue)
 * need an account.
 */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/review",
  "/notebook",
  "/mistakes",
  "/onboarding",
  "/tests/history",
  "/attempts",
  "/roadmap/report",
  "/progress",
  "/speaking/history",
] as const;

/** Pages that make no sense once signed in. */
export const GUEST_ONLY_PATHS = ["/login", "/signup", "/forgot-password"] as const;

function matches(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => matches(pathname, p));
}

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_PATHS.some((p) => matches(pathname, p));
}

/**
 * Only same-site relative paths are allowed as a post-login destination,
 * so `?next=https://evil.example` or `//evil.example` cannot redirect away.
 */
export function safeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  try {
    const url = new URL(next, "http://localhost");
    if (url.origin !== "http://localhost") return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

export type RouteDecision = { action: "allow" } | { action: "redirect"; to: string };

export function decideRoute(pathname: string, search: string, signedIn: boolean): RouteDecision {
  if (!signedIn && isProtectedPath(pathname)) {
    return { action: "redirect", to: `/login?next=${encodeURIComponent(pathname + search)}` };
  }
  if (signedIn && isGuestOnlyPath(pathname)) {
    const next = new URLSearchParams(search).get("next");
    return { action: "redirect", to: safeNextPath(next) };
  }
  return { action: "allow" };
}
