import { logisticsProxy } from "@/lib/server/logisticsProxy";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/logistics/jobs/:id
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return logisticsProxy(`/logistics/jobs/${encodeURIComponent(id)}`, {
    fallback: "Couldn't load that job.",
  });
}
