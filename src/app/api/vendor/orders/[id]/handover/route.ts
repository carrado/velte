import { NextResponse } from "next/server";

import { requireAuth, fail } from "@/lib/server/guards";
import { handoverVendorOrder } from "@/lib/server/cart";

// POST — a vendor hands a BYOL order to the buyer's courier by typing the
// buyer's 6-digit pickup PIN. The backend checks the PIN, counts wrong
// guesses and locks after a few.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireAuth();
  if ("response" in gate) return gate.response;

  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const order = await handoverVendorOrder(
      id,
      gate.cookie,
      typeof body?.pin === "string" ? body.pin : "",
    );
    return NextResponse.json({ order });
  } catch (err) {
    return fail(err, "Couldn't hand that order over.");
  }
}
