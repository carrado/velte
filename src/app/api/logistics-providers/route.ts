import { NextResponse } from "next/server";

import { fail } from "@/lib/server/guards";
import { getActorAuth } from "@/lib/server/buyerGuards";
import { backendData } from "@/lib/server/backend";
import type {
  LogisticsApplicationPayload,
  LogisticsApplicationResult,
} from "@/types/logistics";

// POST /api/logistics-providers — a logistics company applies, with KYC.
// Public: the signup page's "logistics firm" option and the invitation-email
// link both reach it with no session. A session, when present, is forwarded
// so the backend can record who submitted. Nothing goes live until Velte
// reviews the application.
export async function POST(req: Request) {
  const actor = await getActorAuth();

  try {
    const body = (await req.json()) as Partial<LogisticsApplicationPayload>;
    const result = await backendData<LogisticsApplicationResult>(
      "/logistics-providers",
      {
        method: "POST",
        cookie: actor?.cookie,
        body: {
          businessName: body?.businessName,
          contactEmail: body?.contactEmail,
          phone: body?.phone,
          coverageArea: body?.coverageArea,
          services: body?.services,
          description: body?.description,
          registrationNumber: body?.registrationNumber,
          businessAddress: body?.businessAddress,
          directorName: body?.directorName,
          idType: body?.idType,
          idNumber: body?.idNumber,
          inviteToken: body?.inviteToken,
        },
      },
    );
    return NextResponse.json({ application: result }, { status: 201 });
  } catch (err) {
    return fail(err, "Could not submit your application.");
  }
}
