import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { fail } from "@/lib/server/guards";
import type { SetupDetails } from "@/types/logistics";

type Ctx = { params: Promise<{ token: string }> };

// GET /api/logistics-auth/setup/:token   (public)
// Lets the setup page greet the company by name before it picks a password.
export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  try {
    const details = await backendData<SetupDetails>(
      `/logistics-auth/setup/${encodeURIComponent(token)}`,
    );
    return NextResponse.json({ setup: details });
  } catch (err) {
    return fail(err, "Couldn't open that link.");
  }
}
