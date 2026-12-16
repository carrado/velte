import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { fail } from "@/lib/server/guards";
import { requireLogisticsAuth } from "@/lib/server/logisticsGuards";
import type { LogisticsFirmProfile } from "@/types/logistics";

// GET /api/logistics-auth/me
export async function GET() {
  const gate = await requireLogisticsAuth();
  if ("response" in gate) return gate.response;
  try {
    const data = await backendData<{ firm: LogisticsFirmProfile }>(
      "/logistics-auth/me",
      { cookie: gate.cookie },
    );
    return NextResponse.json({ firm: data.firm });
  } catch (err) {
    return fail(err, "Couldn't load your account.");
  }
}
