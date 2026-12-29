import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { jsonError } from "./guards";
import { AUTH_COOKIE, verifySession } from "./session";

/* Buyer-side guards on the single session (unified identity, 2026-12-29).
 *
 * A buyer is a User (or Buyer-only subject) whose `activeRole` is "buyer";
 * the auth_token JWT carries that role and the Buyer id. The legacy
 * `buyer_auth_token` cookie is retired. */

export const unauthorizedBuyer = () => jsonError(401, "Not authenticated.");

type ResolvedBuyer = { buyerId: string; cookie: string };

async function resolveBuyer(): Promise<ResolvedBuyer | null> {
  const jar = await cookies();

  const token = jar.get(AUTH_COOKIE)?.value;
  if (token) {
    const session = await verifySession(token);
    if (session?.activeRole === "buyer") {
      return {
        buyerId: session.buyerId ?? session.userId,
        cookie: `${AUTH_COOKIE}=${token}`,
      };
    }
  }
  return null;
}

async function resolveBuyerLenient(): Promise<ResolvedBuyer | null> {
  try {
    return await resolveBuyer();
  } catch {
    return null;
  }
}

export async function requireBuyerAuth(): Promise<
  ResolvedBuyer | { response: NextResponse }
> {
  const buyer = await resolveBuyer();
  if (!buyer) return { response: unauthorizedBuyer() };
  return buyer;
}

/** Like getOptionalUserId, for pages that render fine for a logged-out
 * visitor and only need to know IF a buyer happens to be signed in. */
export async function getOptionalBuyerId(): Promise<string | null> {
  const buyer = await resolveBuyerLenient();
  return buyer?.buyerId ?? null;
}

/** Like getOptionalBuyerId, but also hands back the cookie string a caller
 * needs to forward to the backend (see requireBuyerAuth). */
export async function getOptionalBuyerAuth(): Promise<ResolvedBuyer | null> {
  return resolveBuyerLenient();
}

/** Either session, for the Buyer Request routes (2026-09-27). Hands the
 * BACKEND both sessions rather than deciding ownership here. */
export async function getActorAuth(): Promise<{
  type: "buyer" | "vendor";
  id: string;
  cookie: string;
} | null> {
  const jar = await cookies();

  const token = jar.get(AUTH_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;
  if (session) {
    const type = session.activeRole === "buyer" ? "buyer" : "vendor";
    return {
      type,
      id:
        type === "buyer" ? (session.buyerId ?? session.userId) : session.userId,
      cookie: `${AUTH_COOKIE}=${token}`,
    };
  }

  return null;
}
