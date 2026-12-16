import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { getActorAuth } from "@/lib/server/buyerGuards";
import { fail } from "@/lib/server/guards";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getActorAuth();
  if (!actor) {
    return NextResponse.json(
      { error: "Sign in to approve this work." },
      { status: 401 },
    );
  }

  const { id } = await params;

  try {
    const data = await backendData(`/hub/gigs/${id}/approve`, {
      method: "POST",
      cookie: actor.cookie,
    });
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return fail(err, "Couldn't approve this work.");
  }
}
