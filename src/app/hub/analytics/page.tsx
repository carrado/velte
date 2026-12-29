import { redirect } from "next/navigation";

import { HubAnalyticsPage } from "@/components/hub/HubAnalyticsPage";
import { getOptionalVendorAuth } from "@/lib/server/guards";
import { getViewerKind } from "@/lib/server/viewer";

export default async function Page() {
  const vendor = await getOptionalVendorAuth();
  if (!vendor) redirect("/hub");
  return <HubAnalyticsPage userId={vendor.userId} />;
}
