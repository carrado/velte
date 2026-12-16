import { NextResponse } from "next/server";

import { backendData } from "@/lib/server/backend";
import { fail } from "@/lib/server/guards";
import { requireLogisticsAuth } from "@/lib/server/logisticsGuards";

/* One call through the BFF for a signed-in logistics firm: gate on the firm
   cookie, forward to the backend with it, unwrap `{ success, data }`, and turn
   a failure into the usual `{ error }` response. The job and payout routes are
   all this shape, so they share it rather than repeating the same try/catch. */

export async function logisticsProxy(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    /** Shown when the backend gives no message of its own. */
    fallback: string;
    status?: number;
  },
) {
  const gate = await requireLogisticsAuth();
  if ("response" in gate) return gate.response;
  try {
    const data = await backendData<unknown>(path, {
      method: options.method ?? "GET",
      cookie: gate.cookie,
      body: options.body,
    });
    return NextResponse.json(data ?? { ok: true }, {
      status: options.status ?? 200,
    });
  } catch (err) {
    return fail(err, options.fallback);
  }
}

/** The JSON body of a request, or an empty object when there is none. */
export async function readBody<T extends object>(
  req: Request,
): Promise<Partial<T>> {
  const body = await req.json().catch(() => null);
  return body && typeof body === "object" ? (body as Partial<T>) : {};
}
