import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { requireBuyerAuth } from "@/lib/server/buyerGuards";
import { fail } from "@/lib/server/guards";
import type { ReassignOptions } from "@/types/logistics";

// GET /api/cart/orders/:id/delivery/options
// Other delivery companies that can take a paid order whose first company
// declined or never answered, none costing more than the buyer already paid.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;
  const { id } = await params;
  try {
    const data = await backendData<ReassignOptions>(
      `/cart/orders/${encodeURIComponent(id)}/delivery/options`,
      { cookie: gate.cookie },
    );
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't look up other delivery companies.");
  }
}
