import { NextResponse } from "next/server";

import { fail, applySetCookies } from "@/lib/server/guards";
import { backendFetchWithCookies } from "@/lib/server/backend";
import type { LogisticsFirm } from "@/types/logistics";

// POST /api/logistics-auth/setup   (public — the link in the approval email)
// Spends the one-time link: the backend sets the password, activates the
// account and answers with the session cookie, relayed here.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    token?: string;
    password?: string;
  };
  try {
    const { data, setCookie } = await backendFetchWithCookies<{
      data: { firm: LogisticsFirm };
    }>("/logistics-auth/setup", {
      method: "POST",
      body: { token: body.token, password: body.password },
    });
    return applySetCookies(
      NextResponse.json({ firm: data.data.firm }),
      setCookie,
    );
  } catch (err) {
    return fail(err, "Couldn't set up your account.");
  }
}
