import { logisticsProxy } from "@/lib/server/logisticsProxy";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/logistics/jobs/:id/accept
export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return logisticsProxy(`/logistics/jobs/${encodeURIComponent(id)}/accept`, {
    method: "POST",
    fallback: "Couldn't accept that job.",
  });
}
