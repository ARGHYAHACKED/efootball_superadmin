/**
 * API client. The access token lives in memory only; the refresh token is an
 * httpOnly cookie scoped to /api/v1/auth. On 401 we refresh once (single-flight)
 * and retry. All requests are same-origin via the Next.js rewrite.
 */
import type { AuthTokens } from "@kickoff/shared";

const BASE = "/api/v1";

let accessToken: string | null = null;
let refreshing: Promise<AuthTokens | null> | null = null;
const listeners = new Set<(t: AuthTokens | null) => void>();

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: string[],
  ) {
    super(message);
  }
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}
export function getAccessToken() {
  return accessToken;
}
/** Auth provider subscribes so a silent refresh updates the signed-in user. */
export function onTokenRefresh(fn: (t: AuthTokens | null) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function refreshSession(): Promise<AuthTokens | null> {
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await fetch(`${BASE}/auth/refresh`, { method: "POST", credentials: "include" });
        if (!res.ok) {
          accessToken = null;
          listeners.forEach((l) => l(null));
          return null;
        }
        const data = (await res.json()) as AuthTokens;
        accessToken = data.accessToken;
        listeners.forEach((l) => l(data));
        return data;
      } catch {
        return null;
      } finally {
        setTimeout(() => (refreshing = null), 0);
      }
    })();
  }
  return refreshing;
}

async function parseError(res: Response): Promise<ApiError> {
  let message = res.statusText || "Request failed";
  let details: string[] | undefined;
  try {
    const body = await res.json();
    if (Array.isArray(body.message)) {
      details = body.message;
      message = body.message[0];
    } else if (body.message) {
      message = body.message;
    }
  } catch {
    /* non-JSON */
  }
  if (res.status === 429) message = "Too many requests. Please slow down and try again shortly.";
  // 503 messages are written on purpose (e.g. "Google refused access…"), so show them.
  if (res.status >= 500 && res.status !== 503 && !details) message = "Something went wrong on our side. Please try again.";
  return new ApiError(res.status, message, details);
}

type Body = Record<string, unknown> | unknown[] | FormData | undefined;

export async function api<T = unknown>(path: string, init: { method?: string; body?: Body; signal?: AbortSignal } = {}, retry = true): Promise<T> {
  const headers: Record<string, string> = {};
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (init.body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
      headers,
      credentials: "include",
      body: init.body === undefined ? undefined : isForm ? (init.body as FormData) : JSON.stringify(init.body),
      signal: init.signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiError(0, "Network error. Check your connection and try again.");
  }

  if (res.status === 401 && retry && !path.startsWith("/auth/")) {
    const refreshed = await refreshSession();
    if (refreshed) return api<T>(path, init, false);
  }
  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const get = <T>(path: string, signal?: AbortSignal) => api<T>(path, { signal });
export const post = <T>(path: string, body: Body = {}) => api<T>(path, { method: "POST", body });
export const patch = <T>(path: string, body: Body = {}) => api<T>(path, { method: "PATCH", body });
export const del = <T>(path: string, body?: Body) => api<T>(path, { method: "DELETE", body });

export async function uploadImage(file: File, folder: "avatars" | "covers" | "evidence" | "posts" | "banners") {
  const fd = new FormData();
  fd.append("file", file);
  return api<{ url: string; key: string }>(`/uploads/image?folder=${folder}`, { method: "POST", body: fd });
}

/** Build a query string, skipping empty values. */
export function qs(params: Record<string, string | number | boolean | undefined | null>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function errorMessage(err: unknown) {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}
