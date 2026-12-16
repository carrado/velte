import { logisticsProxy } from "@/lib/server/logisticsProxy";

// GET /api/logistics/jobs?tab=offers|active|history&page=
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = new URLSearchParams();
  const tab = searchParams.get("tab");
  const page = searchParams.get("page");
  if (tab) query.set("tab", tab);
  if (page) query.set("page", page);
  const qs = query.toString();
  return logisticsProxy(`/logistics/jobs${qs ? `?${qs}` : ""}`, {
    fallback: "Couldn't load your delivery jobs.",
  });
}
