import { logisticsProxy, readBody } from "@/lib/server/logisticsProxy";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/logistics/jobs/:id/decline  { reason? }
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await readBody<{ reason: string }>(req);
  return logisticsProxy(`/logistics/jobs/${encodeURIComponent(id)}/decline`, {
    method: "POST",
    body: { reason: body.reason },
    fallback: "Couldn't decline that job.",
  });
}
