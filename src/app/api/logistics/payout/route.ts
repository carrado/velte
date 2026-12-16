import { logisticsProxy, readBody } from "@/lib/server/logisticsProxy";

// GET /api/logistics/payout
export async function GET() {
  return logisticsProxy("/logistics/payout", {
    fallback: "Couldn't load your payout account.",
  });
}

// POST /api/logistics/payout  { bankCode, accountNumber }
export async function POST(req: Request) {
  const body = await readBody<{ bankCode: string; accountNumber: string }>(req);
  return logisticsProxy("/logistics/payout", {
    method: "POST",
    body: { bankCode: body.bankCode, accountNumber: body.accountNumber },
    fallback: "Couldn't save that account.",
  });
}

// DELETE /api/logistics/payout
export async function DELETE() {
  return logisticsProxy("/logistics/payout", {
    method: "DELETE",
    fallback: "Couldn't remove your payout account.",
  });
}
