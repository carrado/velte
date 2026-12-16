import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { fail, jsonError } from "@/lib/server/guards";
import { requireLogisticsAuth } from "@/lib/server/logisticsGuards";
import type { CoverageInput, CoverageList } from "@/types/logistics";

// GET /api/logistics/coverage
export async function GET() {
  const gate = await requireLogisticsAuth();
  if ("response" in gate) return gate.response;
  try {
    const data = await backendData<CoverageList>("/logistics/coverage", {
      cookie: gate.cookie,
    });
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't load your coverage.");
  }
}

// POST /api/logistics/coverage
export async function POST(req: Request) {
  const gate = await requireLogisticsAuth();
  if ("response" in gate) return gate.response;

  const body = (await req
    .json()
    .catch(() => null)) as Partial<CoverageInput> | null;
  if (!body) return jsonError(400, "Enter the coverage details.");

  try {
    const data = await backendData<CoverageList>("/logistics/coverage", {
      method: "POST",
      cookie: gate.cookie,
      body: {
        state: body.state,
        cities: body.cities,
        pricePerKmKobo: body.pricePerKmKobo,
        minimumChargeKobo: body.minimumChargeKobo,
      },
    });
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return fail(err, "Couldn't add that coverage area.");
  }
}
