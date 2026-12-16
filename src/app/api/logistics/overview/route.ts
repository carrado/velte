import { logisticsProxy } from "@/lib/server/logisticsProxy";

// GET /api/logistics/overview
export async function GET() {
  return logisticsProxy("/logistics/overview", {
    fallback: "Couldn't load your overview.",
  });
}
