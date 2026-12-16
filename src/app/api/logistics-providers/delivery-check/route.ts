import { NextResponse } from "next/server";

import { fail } from "@/lib/server/guards";
import { backendData } from "@/lib/server/backend";
import type { DeliveryCheck } from "@/types/logistics";

// POST /api/logistics-providers/delivery-check — public. Can this buyer use
// their own rider, or collect in person? Only the verdict comes back; the
// vendor's location never leaves the server.
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { productId?: string; state?: string };
    const check = await backendData<DeliveryCheck>(
      "/logistics-providers/delivery-check",
      {
        method: "POST",
        body: { productId: body?.productId, state: body?.state },
      },
    );
    return NextResponse.json({ check });
  } catch (err) {
    return fail(err, "Could not check delivery.");
  }
}
