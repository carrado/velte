import { NextResponse } from "next/server";

import { fail, jsonError } from "@/lib/server/guards";
import { getActorAuth } from "@/lib/server/buyerGuards";
import { backendData } from "@/lib/server/backend";
import type {
  CompanyInvitePayload,
  CompanyInviteResult,
} from "@/types/logistics";

// POST /api/logistics-providers/company-invites — a signed-in buyer (or
// vendor) suggests a logistics company by name and email. The backend emails
// the company a link to the real KYC form.
export async function POST(req: Request) {
  const actor = await getActorAuth();
  if (!actor) return jsonError(401, "Sign in to invite a logistics company.");

  try {
    const body = (await req.json()) as Partial<CompanyInvitePayload>;
    const invite = await backendData<CompanyInviteResult>(
      "/logistics-providers/company-invites",
      {
        method: "POST",
        cookie: actor.cookie,
        body: { companyName: body?.companyName, email: body?.email },
      },
    );
    return NextResponse.json({ invite }, { status: 201 });
  } catch (err) {
    return fail(err, "Could not send the invitation.");
  }
}
