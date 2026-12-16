import { logisticsProxy } from "@/lib/server/logisticsProxy";

// GET /api/logistics/payout/banks
export async function GET() {
  return logisticsProxy("/logistics/payout/banks", {
    fallback: "Couldn't load the bank list.",
  });
}
