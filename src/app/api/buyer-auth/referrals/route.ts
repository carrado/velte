import { NextResponse } from "next/server";

import { fail } from "@/lib/server/guards";
import { requireBuyerAuth } from "@/lib/server/buyerGuards";
import { backendData } from "@/lib/server/backend";
import type { MyBuyerReferrals } from "@/types/referral";

/** GET /api/buyer-auth/referrals — signed-in buyer's code, stats, history. */
export async function GET() {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;
  try {
    const data = await backendData<MyBuyerReferrals>("/buyer-auth/referrals", {
      cookie: gate.cookie,
    });
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Failed to load your referrals.");
  }
}
