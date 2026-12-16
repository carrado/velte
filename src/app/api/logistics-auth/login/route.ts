import { NextResponse } from "next/server";

import { fail, applySetCookies } from "@/lib/server/guards";
import { backendFetchWithCookies } from "@/lib/server/backend";
import type { LogisticsFirm } from "@/types/logistics";

// POST /api/logistics-auth/login   (public — sets logistics_auth_token)
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    email?: string;
    password?: string;
  };
  try {
    const { data, setCookie } = await backendFetchWithCookies<{
      data: { firm: LogisticsFirm };
    }>("/logistics-auth/login", {
      method: "POST",
      body: { email: body.email, password: body.password },
    });
    return applySetCookies(
      NextResponse.json({ firm: data.data.firm }),
      setCookie,
    );
  } catch (err) {
    return fail(err, "Sign-in failed.");
  }
}
