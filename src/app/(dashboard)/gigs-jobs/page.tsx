import { Suspense } from "react";
import type { Metadata } from "next";

import { BuyerGigsPage } from "@/components/hub/BuyerGigsPage";
import { BuyerHubGate } from "@/components/hub/BuyerHubGate";
import { VendorOpportunitiesPage } from "@/components/opportunities/VendorOpportunitiesPage";
import { getViewerKind } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "Gigs & Jobs | Velte",
  description:
    "Win vendor tasks, storefront audits, and earn cash rewards, or post gigs and jobs for your business.",
  robots: { index: false, follow: false },
};

// One URL, two views — a vendor session sees the vendor Gigs & Jobs manager
// (gigs & jobs they posted), while a buyer-only session sees the buyer
// Gigs & Jobs page (exploring tasks & tracking won gigs).
export default async function Page() {
  const viewer = await getViewerKind();
  if (viewer === "buyer") return <BuyerGigsPage />;
  if (viewer === "guest") return <BuyerHubGate />;
  return (
    <Suspense fallback={null}>
      <VendorOpportunitiesPage />
    </Suspense>
  );
}
