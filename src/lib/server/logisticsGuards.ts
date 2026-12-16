import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

import { jsonError } from "./guards";

/* The logistics firm's session, read in the BFF. Counterpart to guards.ts's
   requireAuth and buyerGuards.ts's requireBuyerAuth, on its own cookie.

   Unlike those, it does not verify the JWT here: the backend's
   verifyLogisticsAuth is the one place that also checks the firm still exists
   and is active, so a second signature check on this side would add nothing
   but a second copy of JWT_SECRET handling. An absent cookie is turned away
   here so no pointless upstream call is made. */

export const LOGISTICS_AUTH_COOKIE = "logistics_auth_token";

export async function requireLogisticsAuth(): Promise<
  { cookie: string } | { response: NextResponse }
> {
  const token = (await cookies()).get(LOGISTICS_AUTH_COOKIE)?.value;
  if (!token) return { response: jsonError(401, "Not authenticated.") };
  return { cookie: `${LOGISTICS_AUTH_COOKIE}=${token}` };
}
