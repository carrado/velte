import { NextResponse } from "next/server";

import { requireBuyerAuth } from "@/lib/server/buyerGuards";
import { fail } from "@/lib/server/guards";
import { quoteCart } from "@/lib/server/cart";
import { geocodeDeliveryAddress } from "@/lib/server/deliveryGeocode";

export async function POST(req: Request) {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;

  try {
    const body = await req.json();
    const byol = body?.byol ?? null;
    const f = body?.fulfillment ?? {};

    // A Velte delivery company is priced by distance, so the quote needs the
    // buyer's spot. Geocoded HERE from the typed address, same as checkout —
    // never taken from the browser — and cached so both land on one point.
    const pricedByFirm =
      byol?.courierKind === "company" && Boolean(byol?.logisticsFirmId);
    const coords = pricedByFirm
      ? await geocodeDeliveryAddress(f.address, f.state)
      : null;

    const quote = await quoteCart(
      {
        items: body?.items,
        byol: pricedByFirm
          ? {
              courierKind: "company",
              courierName: String(byol.courierName ?? ""),
              logisticsFirmId: byol.logisticsFirmId,
            }
          : null,
        fulfillment: pricedByFirm
          ? { state: f.state ?? null, coords }
          : undefined,
      },
      gate.cookie,
    );
    return NextResponse.json(quote);
  } catch (err) {
    return fail(err, "Couldn't price that cart.");
  }
}
