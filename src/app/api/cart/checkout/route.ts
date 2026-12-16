import { NextResponse } from "next/server";

import { requireBuyerAuth } from "@/lib/server/buyerGuards";
import { fail } from "@/lib/server/guards";
import { checkoutCart } from "@/lib/server/cart";
import { geocodeDeliveryAddress } from "@/lib/server/deliveryGeocode";

export async function POST(req: Request) {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;

  try {
    const body = await req.json();
    const f = body?.fulfillment ?? {};
    const byol = body?.byol ?? null;

    // A personal rider is only for deliveries that are not too far from the
    // vendor, and a Velte delivery company is priced by distance — either way
    // the backend needs to know roughly where the buyer is. It is geocoded HERE
    // from the typed address — never taken from the browser, which could
    // otherwise just claim to be next door. A failed lookup is not a refusal
    // for a rider: the state rule still applies, only the distance check is
    // skipped. A company's price falls back to the two-state estimate.
    const needsCoords =
      byol?.courierKind === "personal" ||
      (byol?.courierKind === "company" && Boolean(byol?.logisticsFirmId));
    const coords = needsCoords
      ? await geocodeDeliveryAddress(f.address, f.state)
      : null;

    const result = await checkoutCart(
      {
        items: body?.items,
        fulfillment: {
          name: f.name,
          phone: f.phone,
          address: f.address ?? null,
          state: f.state ?? null,
          coords,
        },
        byol,
        // What the buyer was shown; the backend refuses (409) if it moved.
        expectedDeliveryFeeKobo:
          typeof body?.expectedDeliveryFeeKobo === "number"
            ? body.expectedDeliveryFeeKobo
            : undefined,
      },
      gate.cookie,
    );
    return NextResponse.json(result);
  } catch (err) {
    return fail(err, "Couldn't start checkout.");
  }
}
