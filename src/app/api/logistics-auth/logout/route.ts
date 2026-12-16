import { NextResponse } from "next/server";

import { applySetCookies } from "@/lib/server/guards";
import { backendFetchWithCookies } from "@/lib/server/backend";
import { LOGISTICS_AUTH_COOKIE } from "@/lib/server/logisticsGuards";

// POST /api/logistics-auth/logout
// Ends only the logistics session. A vendor or buyer signed in on the same
// browser keeps theirs.
export async function POST() {
  let setCookie: string[] = [];
  try {
    ({ setCookie } = await backendFetchWithCookies("/logistics-auth/logout", {
      method: "POST",
      body: {},
    }));
  } catch {
    // The cookie is cleared below regardless: signing out must not depend on
    // the backend being reachable.
  }
  const res = applySetCookies(NextResponse.json({ ok: true }), setCookie);
  res.cookies.delete(LOGISTICS_AUTH_COOKIE);
  return res;
}
