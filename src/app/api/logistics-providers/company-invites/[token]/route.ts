import { NextResponse } from "next/server";

import { fail } from "@/lib/server/guards";
import { backendData } from "@/lib/server/backend";
import type { CompanyInviteDetails } from "@/types/logistics";

// GET — PUBLIC. The page a company opens from its invitation email has no
// session; the unguessable token is the credential.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  try {
    const invite = await backendData<CompanyInviteDetails>(
      `/logistics-providers/company-invites/${encodeURIComponent(token)}`,
    );
    return NextResponse.json({ invite });
  } catch (err) {
    return fail(err, "Could not open this invitation.");
  }
}
