/* API client for the logistics firm's own session — deliberately separate from
   api-client.ts's `api` and from buyer-api-client.ts, for the same reason the
   buyer one is: `api` treats every 401 as an expired VENDOR session (clears
   useUserStore, redirects to /auth/login) and shows the blocked-account modal
   on 423. A logistics firm is a third account type on its own cookie
   (logistics_auth_token); a wrong password or a stale firm session must never
   touch a vendor session that may be open in the same browser.

   Throws ApiError and leaves every decision to the caller. */

import { ApiError } from "@/lib/api-client";

async function request<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...options.headers },
      ...options,
    });
  } catch {
    throw new ApiError(
      0,
      "Couldn't reach the server. Please check your internet connection and try again.",
    );
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* no body */
  }

  if (!res.ok) {
    const fallback =
      res.status >= 500
        ? "We're having trouble reaching the server. Please try again in a moment."
        : "Something went wrong. Please try again.";
    const rawError = (data as { error?: unknown } | null)?.error;
    const message =
      typeof rawError === "string" && rawError.trim() ? rawError : fallback;
    throw new ApiError(res.status, message, data);
  }

  return data as T;
}

export const logisticsApi = {
  get: <T = unknown>(path: string) => request<T>(path, { method: "GET" }),
  post: <T = unknown>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  patch: <T = unknown>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  del: <T = unknown>(path: string) => request<T>(path, { method: "DELETE" }),
};
