import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { requireBuyerAuth } from "@/lib/server/buyerGuards";
import { fail } from "@/lib/server/guards";

// There is no GET: the saved account is part of the session payload
// (`/api/auth/session` → `buyer.payout`).

export async function POST(req: Request) {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;
  const body = await req.json().catch(() => null);
  try {
    const data = await backendData("/buyer-payouts", {
      method: "POST",
      body,
      cookie: gate.cookie,
    });
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return fail(err, "Couldn't save that account.");
  }
}
