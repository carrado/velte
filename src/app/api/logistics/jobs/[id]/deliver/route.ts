import { logisticsProxy, readBody } from "@/lib/server/logisticsProxy";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/logistics/jobs/:id/deliver  { code, note? }
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await readBody<{ code: string; note: string }>(req);
  return logisticsProxy(`/logistics/jobs/${encodeURIComponent(id)}/deliver`, {
    method: "POST",
    body: { code: body.code, note: body.note },
    fallback: "Couldn't confirm that delivery.",
  });
}
