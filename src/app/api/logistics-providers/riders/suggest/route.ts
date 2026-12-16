import { NextResponse } from "next/server";

import { fail, jsonError } from "@/lib/server/guards";
import { getActorAuth } from "@/lib/server/buyerGuards";
import { backendData } from "@/lib/server/backend";
import type {
  RiderSuggestPayload,
  RiderSuggestResult,
} from "@/types/logistics";

// POST /api/logistics-providers/riders/suggest — a signed-in buyer names a
// personal dispatch rider. A rider Velte has not met is texted to confirm; a
// known one is just told an order is coming.
export async function POST(req: Request) {
  const actor = await getActorAuth();
  if (!actor) return jsonError(401, "Sign in to add a rider.");

  try {
    const body = (await req.json()) as Partial<RiderSuggestPayload>;
    const rider = await backendData<RiderSuggestResult>(
      "/logistics-providers/riders/suggest",
      {
        method: "POST",
        cookie: actor.cookie,
        body: {
          name: body?.name,
          phone: body?.phone,
          productId: body?.productId,
          state: body?.state,
          productTitle: body?.productTitle,
          vendorName: body?.vendorName,
        },
      },
    );
    return NextResponse.json({ rider }, { status: 201 });
  } catch (err) {
    return fail(err, "Could not add the rider.");
  }
}
