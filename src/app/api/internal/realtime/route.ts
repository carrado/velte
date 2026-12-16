import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import {
  broadcastHubEvent,
  triggerImmediateUserSync,
} from "@/server/hubWsServer";

// Real-time signals from velte-backend (2026-12-09). The browser socket server
// lives in this process, so the API tells it when a gig, an order or a
// notification changed — including changes that never pass through a BFF
// route (Paystack webhooks, background jobs).
//
// Signals carry ids only. Clients refetch through their own authorised
// endpoints, so nothing sensitive crosses the socket.

interface RealtimeBody {
  type?: "entity" | "notify";
  entity?: string;
  entityId?: string;
  userId?: string;
}

function secretsMatch(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const expected = process.env.REALTIME_INTERNAL_SECRET;
  if (
    !expected ||
    !secretsMatch(req.headers.get("x-realtime-internal-secret"), expected)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as RealtimeBody | null;

  if (body?.type === "entity") {
    if (
      (body.entity === "gig" || body.entity === "order") &&
      typeof body.entityId === "string" &&
      body.entityId
    ) {
      broadcastHubEvent({
        type: "ENTITY_CHANGED",
        entity: body.entity,
        entityId: body.entityId,
      });
      return NextResponse.json({ ok: true });
    }
  } else if (body?.type === "notify" && typeof body.userId === "string") {
    void triggerImmediateUserSync({
      userId: body.userId,
      checkNotifications: true,
      checkRequests: true,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Bad signal" }, { status: 400 });
}
