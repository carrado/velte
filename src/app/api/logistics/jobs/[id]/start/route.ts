import { logisticsProxy } from "@/lib/server/logisticsProxy";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/logistics/jobs/:id/start
export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return logisticsProxy(`/logistics/jobs/${encodeURIComponent(id)}/start`, {
    method: "POST",
    fallback: "Couldn't start that delivery.",
  });
}
