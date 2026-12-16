import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { requireBuyerAuth } from "@/lib/server/buyerGuards";
import { geocodeDeliveryAddress } from "@/lib/server/deliveryGeocode";
import { fail, jsonError } from "@/lib/server/guards";
import type { DeliveryOptions } from "@/types/logistics";

// POST /api/delivery/quote  { vendorId, state, address? }
// The Velte delivery companies that can carry this vendor's goods to `state`,
// priced for the journey. With an address the price is exact; without one it
// is an estimate from the two states, and the options say so.
export async function POST(req: Request) {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;

  const body = (await req.json().catch(() => null)) as {
    vendorId?: string;
    state?: string;
    address?: string | null;
  } | null;
  if (!body?.vendorId || !body.state) {
    return jsonError(400, "Choose the state this order is going to.");
  }

  try {
    const coords = await geocodeDeliveryAddress(body.address, body.state);
    const data = await backendData<DeliveryOptions>("/delivery/quote", {
      method: "POST",
      cookie: gate.cookie,
      body: { vendorId: body.vendorId, state: body.state, coords },
    });
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't look up delivery companies.");
  }
}
