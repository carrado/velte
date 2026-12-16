import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { requireBuyerAuth } from "@/lib/server/buyerGuards";
import { fail, jsonError } from "@/lib/server/guards";
import type {
  CasualServiceInput,
  CasualServiceList,
} from "@/types/casualService";

export async function GET() {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;

  try {
    const data = await backendData<CasualServiceList>("/buyer-services/mine", {
      cookie: gate.cookie,
    });
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't load your services.");
  }
}

export async function POST(req: Request) {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;

  const body = (await req
    .json()
    .catch(() => null)) as CasualServiceInput | null;
  if (!body) return jsonError(400, "A service is required.");

  try {
    const data = await backendData<CasualServiceList>("/buyer-services", {
      method: "POST",
      body,
      cookie: gate.cookie,
    });
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    return fail(err, "Couldn't add that service.");
  }
}
