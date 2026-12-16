import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { getActorAuth } from "@/lib/server/buyerGuards";
import { fail } from "@/lib/server/guards";

export async function GET() {
  try {
    const data = await backendData("/hub/jobs", { method: "GET" });
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return fail(err, "Couldn't load open jobs.");
  }
}

export async function POST(req: Request) {
  const actor = await getActorAuth();
  if (!actor) {
    return NextResponse.json(
      { error: "Sign in to post a job." },
      { status: 401 },
    );
  }

  const body = await req.json().catch(() => null);

  try {
    const data = await backendData("/hub/jobs", {
      method: "POST",
      body,
      cookie: actor.cookie,
    });
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return fail(err, "Couldn't post this job.");
  }
}
