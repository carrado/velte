import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { requireBuyerAuth } from "@/lib/server/buyerGuards";
import { fail, jsonError } from "@/lib/server/guards";
import type {
  CasualServiceInput,
  CasualServiceList,
} from "@/types/casualService";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  const body = (await req
    .json()
    .catch(() => null)) as Partial<CasualServiceInput> | null;
  if (!body) return jsonError(400, "Nothing to update.");

  try {
    const data = await backendData<CasualServiceList>(`/buyer-services/${id}`, {
      method: "PATCH",
      body,
      cookie: gate.cookie,
    });
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't update that service.");
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const gate = await requireBuyerAuth();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  try {
    const data = await backendData<CasualServiceList>(`/buyer-services/${id}`, {
      method: "DELETE",
      cookie: gate.cookie,
    });
    return NextResponse.json(data);
  } catch (err) {
    return fail(err, "Couldn't remove that service.");
  }
}
