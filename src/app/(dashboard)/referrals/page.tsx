import type { Metadata } from "next";

import { BuyerReferralPage } from "@/components/referrals/BuyerReferralPage";
import ReferralPage from "@/components/referrals/ReferralPage";
import { getViewerKind } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "Referrals · Velte",
  description: "Share Velte with friends and earn credits when they join.",
  robots: { index: false, follow: false },
};

// One URL, two views — a vendor session sees the vendor referral programme, a
// buyer-only session sees the buyer's own code and credits.
export default async function Page() {
  const viewer = await getViewerKind();
  return viewer === "buyer" ? <BuyerReferralPage /> : <ReferralPage />;
}
