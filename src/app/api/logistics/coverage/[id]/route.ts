import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { fail, jsonError } from "@/lib/server/guards";
import { requireLogisticsAuth } from "@/lib/server/logisticsGuards";
import type { CoverageInput, CoverageList } from "@/types/logistics";

type Ctx = { params: Promise<{ id: string }> };

// PATCH /api/logistics/coverage/:id — only the fields sent change.
export async function PATCH(req: Request, { params }: Ctx) {
  const gate = await requireLogisticsAuth();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  const body = (await req.json().catch(() => null)) as
    | (Partial<CoverageInput> & { isActive?: boolean })
    | null;
  if (!body) return jsonError(400, "Nothing to update.");

  try {
    const data = await backendData<CoverageList>(
      `/logistics/coverage/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        cookie: gate.cookie,
        body: {
          cities: body.cities,
          pricePerKmKobo: body.pricePerKmKobo,
          minimumChargeKobo: body.minimumChargeKobo,
          isActive: body.isActive,
        },
      },
    );
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't update that coverage area.");
  }
}

// DELETE /api/logistics/coverage/:id
export async function DELETE(_req: Request, { params }: Ctx) {
  const gate = await requireLogisticsAuth();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  try {
    const data = await backendData<CoverageList>(
      `/logistics/coverage/${encodeURIComponent(id)}`,
      { method: "DELETE", cookie: gate.cookie },
    );
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't remove that coverage area.");
  }
}
