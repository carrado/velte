import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { AUTH_COOKIE, verifySession } from "./session";
import { BackendError } from "./backend";

/* Request guards, ocare-phinas style: read the session cookie, verify it, and
   return either the authenticated context or a ready-to-return error response.
 *
 *   const gate = await requireAuth();
 *   if ("response" in gate) return gate.response;
 *   const { userId, cookie } = gate;   // cookie → forward to backendFetch
 */

export function jsonError(
  status: number,
  message: string,
  fields?: Record<string, string>,
) {
  return NextResponse.json(
    fields ? { error: message, fields } : { error: message },
    { status },
  );
}

export const unauthorized = () => jsonError(401, "Not authenticated.");

/** Map a thrown error to a JSON error response — preserves the upstream status. */
export function fail(err: unknown, fallback: string) {
  if (err instanceof BackendError)
    return jsonError(err.status, err.message, err.fields);
  return jsonError(500, fallback);
}

/** Relay upstream Set-Cookie headers (e.g. the session cookie from login). */
export function applySetCookies(res: NextResponse, setCookie: string[]) {
  for (const c of setCookie) res.headers.append("set-cookie", c);
  return res;
}

export async function requireAuth(): Promise<
  | { userId: string; activeRole: string; cookie: string }
  | { response: NextResponse }
> {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return { response: unauthorized() };

  const session = await verifySession(token);
  if (!session) return { response: unauthorized() };

  return {
    userId: session.userId,
    activeRole: session.activeRole,
    cookie: `${AUTH_COOKIE}=${token}`,
  };
}

/** Like requireAuth, but for pages that must render fine for a logged-out
 * visitor and only need to know IF the viewer happens to be signed in —
 * e.g. the public store page hiding a vendor's own "chat with yourself"
 * CTA when they're viewing their own storefront. Never redirects/errors;
 * null just means "no session, or an invalid one." */
export async function getOptionalUserId(): Promise<string | null> {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySession(token);
  return session?.userId ?? null;
}

/** The vendor-side twin of getOptionalBuyerAuth: the id AND the cookie header
 *  to forward, for a route that must keep working without a session but wants
 *  to act as the vendor when one exists. Added for search metering, which
 *  applies to a signed-in vendor browsing /chat exactly as it does to a
 *  buyer — they just arrive on a different cookie. Never redirects or throws;
 *  null means no session, or an invalid one. */
export async function getOptionalVendorAuth(): Promise<{
  userId: string;
  activeRole: string;
  cookie: string;
} | null> {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySession(token);
  if (!session) return null;
  return {
    userId: session.userId,
    activeRole: session.activeRole,
    cookie: `${AUTH_COOKIE}=${token}`,
  };
}

/** Alias for the single user session (2026-12-27): there is no longer a
 *  separate vendor session. */
export const getOptionalUserAuth = getOptionalVendorAuth;
