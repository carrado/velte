import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { BackendError, backendData } from "@/lib/server/backend";
import { clearSessionCookies } from "@/lib/server/clearSessionCookies";
import { AUTH_COOKIE } from "@/lib/server/session";
import { fail, jsonError } from "@/lib/server/guards";
import type { User } from "@/types/user";
import type { Buyer } from "@/types/buyer";

// GET /api/auth/session — The unified auth & session API (unified identity).
//
// One session cookie (`auth_token`) resolves to one `user` carrying an
// `activeRole` ("buyer" | "vendor"); a buyer also gets their paired `buyer`
// document. The legacy `buyer_auth_token` cookie is retired (2026-12-29).
// - Default (lenient): `{ user, buyer, vendorError }` with 200 OK. Guests
// resolve immediately without touching the network.
// - Strict vendor mode (`?strict=vendor`): 401 if no session, 403 if the
// vendor is unverified.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const strictVendor =
    searchParams.get("strict") === "vendor" ||
    searchParams.get("strict") === "true";

  const jar = await cookies();
  const token = jar.get(AUTH_COOKIE)?.value;

  if (strictVendor && !token) {
    return jsonError(401, "Sign in to access this resource.");
  }

  if (!token) {
    return NextResponse.json({
      user: null,
      buyer: null,
      vendorError: null,
    });
  }

  try {
    const data = await backendData<{
      user: (User & { _id?: string }) | null;
      buyer: (Buyer & { _id?: string }) | null;
      vendorError: {
        status?: number;
        message?: string;
        email?: string;
      } | null;
    }>("/auth/me", { cookie: `${AUTH_COOKIE}=${token}` });

    // Normalise `id ?? _id` — the frontend User/Buyer types depend on `id`
    const user = data.user
      ? { ...data.user, id: data.user.id ?? data.user._id }
      : null;
    const buyer = data.buyer
      ? { ...data.buyer, id: data.buyer.id ?? data.buyer._id }
      : null;

    if (strictVendor) {
      if (data.vendorError) {
        const status = data.vendorError.status ?? 403;
        const msg = data.vendorError.message ?? "Forbidden";
        return NextResponse.json(
          data.vendorError.email
            ? {
                error: msg,
                email: data.vendorError.email,
                fields: { email: data.vendorError.email },
              }
            : { error: msg },
          { status },
        );
      }
      if (!user || user.activeRole === "buyer") {
        return jsonError(401, "Sign in to access this resource.");
      }
      return NextResponse.json({ user, buyer, vendorError: null });
    }

    // Lenient mode: an unverified vendor still holds a real cookie (403).
    const vendorUnverified = data.vendorError?.status === 403;
    if (!user && !vendorUnverified) {
      return clearSessionCookies(
        NextResponse.json(
          {
            user: null,
            buyer: null,
            vendorError: data.vendorError ?? null,
            code: "session_expired",
          },
          { status: 401 },
        ),
        [AUTH_COOKIE],
      );
    }

    return NextResponse.json({
      user,
      buyer,
      vendorError: data.vendorError ?? null,
    });
  } catch (err) {
    if (strictVendor) {
      if (!(err instanceof BackendError) || err.status >= 500) {
        return jsonError(503, "Couldn't check the session right now.");
      }
      return fail(err, "Failed to load profile.");
    }
    if (
      err instanceof BackendError &&
      (err.status === 401 || err.status === 403)
    ) {
      return NextResponse.json({
        user: null,
        buyer: null,
        vendorError: null,
      });
    }
    return NextResponse.json(
      { error: "Couldn't check the session right now." },
      { status: 503 },
    );
  }
}
