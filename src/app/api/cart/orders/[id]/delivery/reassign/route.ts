import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { requireBuyerAuth } from "@/lib/server/buyerGuards";
import { fail, jsonError } from "@/lib/server/guards";
import type { CartOrder } from "@/types/cart";

// POST /api/cart/orders/:id/delivery/reassign  { logisticsFirmId }
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  const body = (await req.json().catch(() => null)) as {
    logisticsFirmId?: string;
  } | null;
  if (!body?.logisticsFirmId)
    return jsonError(400, "Choose a delivery company.");

  try {
    const data = await backendData<{ order: CartOrder }>(
      `/cart/orders/${encodeURIComponent(id)}/delivery/reassign`,
      {
        method: "POST",
        cookie: gate.cookie,
        body: { logisticsFirmId: body.logisticsFirmId },
      },
    );
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't switch delivery company.");
  }
}
