import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { fail, applySetCookies } from "@/lib/server/guards";
import { backendFetchWithCookies } from "@/lib/server/backend";
import { AUTH_COOKIE } from "@/lib/server/session";

// POST /api/auth/logout (clears the session cookie)
//
// Unified identity (2026-12-29): one `auth_token` cookie covers both roles,
// so one call ends whichever session is active. A stale `buyer_auth_token`
// from an old session is swept from the browser as hygiene only.
export async function POST() {
  const jar = await cookies();
  const token = jar.get(AUTH_COOKIE)?.value;

  try {
    const { setCookie } = await backendFetchWithCookies("/auth/logout", {
      method: "POST",
      body: {},
      cookie: token ? `${AUTH_COOKIE}=${token}` : undefined,
    });
    const res = applySetCookies(NextResponse.json({ ok: true }), setCookie);
    res.cookies.delete(AUTH_COOKIE);
    res.cookies.delete("buyer_auth_token");
    return res;
  } catch (err) {
    return fail(err, "Logout failed.");
  }
}
