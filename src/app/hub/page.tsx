import { BuyerHubGate } from "@/components/hub/BuyerHubGate";
import { BuyerHubScreen } from "@/components/hub/BuyerHubScreen";
import { HubVendorView } from "@/components/hub/HubVendorView";
import { getOptionalBuyerAuth } from "@/lib/server/buyerGuards";
import { getOptionalVendorAuth } from "@/lib/server/guards";
import { getViewerKind } from "@/lib/server/viewer";

// One URL for both sides of the Hub. The session cookie's `activeRole`
// decides the view: a vendor gets the business Hub, a buyer the directory,
// a guest the sign-up gate. No query params are read.
export default async function Page() {
  const viewer = await getViewerKind();

  if (viewer === "vendor") {
    const vendor = await getOptionalVendorAuth();
    if (vendor) return <HubVendorView userId={vendor.userId} />;
  }

  const buyer = await getOptionalBuyerAuth();
  if (!buyer) return <BuyerHubGate />;
  return <BuyerHubScreen />;
}
