import { redirect } from "next/navigation";

import { HubBroadcastPage } from "@/components/hub/HubBroadcastPage";
import { getOptionalVendorAuth } from "@/lib/server/guards";
import { getViewerKind } from "@/lib/server/viewer";

export default async function Page() {
  const vendor = await getOptionalVendorAuth();
  if (!vendor) redirect("/hub");
  return <HubBroadcastPage userId={vendor.userId} />;
}
