import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { BACKEND_URL } from "./config";

export class BackendError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "BackendError";
  }
}

/** Server-side call to the backend on behalf of the current request (forwards the session cookie). */
export async function backendFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const h = await headers();
  const forward = new Headers(init.headers);
  const cookie = h.get("cookie");
  if (cookie) forward.set("cookie", cookie);
  const xff = h.get("x-forwarded-for");
  if (xff) forward.set("x-forwarded-for", xff);
  return fetch(new URL(path, BACKEND_URL), { ...init, headers: forward, cache: "no-store" });
}

export async function backendJson<T>(path: string): Promise<T> {
  const res = await backendFetch(path);
  if (!res.ok) {
    let code = "ERROR";
    let message = "Request failed.";
    try {
      const body = (await res.json()) as { error?: { code?: string; message?: string } };
      code = body.error?.code ?? code;
      message = body.error?.message ?? message;
    } catch {
      /* non-JSON */
    }
    if (res.status === 404) notFound();
    if (res.status === 401) redirect("/login");
    throw new BackendError(res.status, code, message);
  }
  return (await res.json()) as T;
}

export type Me = {
  user: { id: string; name: string; email: string; emailVerified: boolean; image: string | null; role: "USER" | "SUPPORT" | "ADMIN"; createdAt: string };
  unread: number;
  preference: { theme: "SYSTEM" | "LIGHT" | "DARK"; locale: string };
};

/** Memoised per request. Null when signed out (or the backend is unreachable, which we treat as signed out). */
export const getMe = cache(async (): Promise<Me | null> => {
  try {
    const res = await backendFetch("/api/me");
    if (res.status === 401) return null;
    if (!res.ok) return null;
    return (await res.json()) as Me;
  } catch {
    return null;
  }
});

/** Which optional sign-in providers the backend has configured. */
export type DemoAccount = { email: string; password: string };

/**
 * The demo account to pre-fill when the backend cannot be asked (cold start, outage, missing BACKEND_URL),
 * so the login form is never left empty. Same defaults as the backend (backend docs/DEMO_ACCOUNT.md).
 */
export function fallbackDemoAccount(
  env: Record<string, string | undefined> = {
    DEMO_ACCOUNT_ENABLED: process.env.DEMO_ACCOUNT_ENABLED,
    DEMO_ACCOUNT_EMAIL: process.env.DEMO_ACCOUNT_EMAIL,
    DEMO_ACCOUNT_PASSWORD: process.env.DEMO_ACCOUNT_PASSWORD,
  },
): DemoAccount | null {
  const enabled = (env.DEMO_ACCOUNT_ENABLED ?? "true").trim().replace(/^["']|["']$/g, "").toLowerCase();
  if (["false", "0", "no", "off"].includes(enabled)) return null;
  const email = env.DEMO_ACCOUNT_EMAIL?.trim() || "demo@example.com";
  const password = env.DEMO_ACCOUNT_PASSWORD || "demo1234";
  return { email, password };
}

async function fetchAuthProviders(): Promise<Response> {
  // One retry: a backend waking from a serverless cold start can miss the first request.
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await backendFetch("/api/auth-providers", { signal: AbortSignal.timeout(8000) });
      if (res.ok || attempt >= 1) return res;
    } catch (err) {
      if (attempt >= 1) throw err;
    }
  }
}

/** Google stays hidden if the backend is unreachable; the demo account falls back to `fallbackDemoAccount`. */
export const getAuthProviders = cache(async (): Promise<{ google: boolean; demo: DemoAccount | null }> => {
  try {
    const res = await fetchAuthProviders();
    if (!res.ok) return { google: false, demo: fallbackDemoAccount() };
    const body = (await res.json()) as { google?: unknown; demo?: { email?: unknown; password?: unknown } | null };
    const d = body.demo;
    const demo = d && typeof d.email === "string" && typeof d.password === "string" && d.email && d.password ? { email: d.email, password: d.password } : null;
    return { google: body.google === true, demo };
  } catch {
    return { google: false, demo: fallbackDemoAccount() };
  }
});

/**
 * For pages/layouts. Layouts do not re-run on client navigation, so every protected page calls this itself.
 * The backend re-validates the session on every data request regardless.
 */
export async function requireMe(returnTo?: string): Promise<Me> {
  const me = await getMe();
  if (!me) redirect(returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login");
  return me;
}
