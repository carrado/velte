import { getOptionalBuyerAuth } from "@/lib/server/buyerGuards";
import { getOptionalVendorAuth } from "@/lib/server/guards";

export type ViewerKind = "vendor" | "buyer" | "guest";

/**
 * Who is looking, decided by the session cookies alone (2026-12-03).
 *
 * Buyers and vendors share URLs (`/orders`, `/notifications`, `/referrals`,
 * `/hub`) — the cookie, not the path, picks the view. A vendor session wins
 * when both are present, exactly as `/hub` already did: a linked buyer can
 * still reach the buyer side by signing out of the vendor session.
 */
export async function getViewerKind(): Promise<ViewerKind> {
  if (await getOptionalVendorAuth()) return "vendor";
  if (await getOptionalBuyerAuth()) return "buyer";
  return "guest";
}
