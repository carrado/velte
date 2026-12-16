import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { fail, jsonError } from "@/lib/server/guards";
import { requireLogisticsAuth } from "@/lib/server/logisticsGuards";
import type { LogisticsFleet } from "@/types/logistics";

// PATCH /api/logistics/fleet — only the fields sent change.
export async function PATCH(req: Request) {
  const gate = await requireLogisticsAuth();
  if ("response" in gate) return gate.response;

  const body = (await req
    .json()
    .catch(() => null)) as Partial<LogisticsFleet> | null;
  if (!body) return jsonError(400, "Nothing to update.");

  try {
    const data = await backendData<{ fleet: LogisticsFleet }>(
      "/logistics/fleet",
      {
        method: "PATCH",
        cookie: gate.cookie,
        body: {
          vehicles: body.vehicles,
          drivers: body.drivers,
          types: body.types,
        },
      },
    );
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't update your fleet.");
  }
}
