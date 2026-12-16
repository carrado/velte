import { NextResponse } from "next/server";

import { BackendError, backendData } from "@/lib/server/backend";
import { getActorAuth } from "@/lib/server/buyerGuards";
import { fail } from "@/lib/server/guards";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await getActorAuth();
  if (!actor) {
    return NextResponse.json(
      { error: "Sign in to submit proof of work." },
      { status: 401 },
    );
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);

  try {
    const data = await backendData(`/hub/gigs/${id}/submit?audience=buyer`, {
      method: "POST",
      body,
      cookie: actor.cookie,
    });
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof BackendError) {
      const code = (err.data as { code?: string } | null)?.code;
      return NextResponse.json(
        { error: err.message, ...(code ? { code } : {}) },
        { status: err.status },
      );
    }
    return fail(err, "Couldn't submit completion proof.");
  }
}
