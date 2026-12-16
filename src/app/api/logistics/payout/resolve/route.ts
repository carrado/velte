import { logisticsProxy, readBody } from "@/lib/server/logisticsProxy";

// POST /api/logistics/payout/resolve  { bankCode, accountNumber }
export async function POST(req: Request) {
  const body = await readBody<{ bankCode: string; accountNumber: string }>(req);
  return logisticsProxy("/logistics/payout/resolve", {
    method: "POST",
    body: { bankCode: body.bankCode, accountNumber: body.accountNumber },
    fallback: "We couldn't find that account.",
  });
}
