import { redirect } from "next/navigation";

import { HubBoostPage } from "@/components/hub/HubBoostPage";
import { getOptionalVendorAuth } from "@/lib/server/guards";
import { getViewerKind } from "@/lib/server/viewer";

export default async function Page() {
  const vendor = await getOptionalVendorAuth();
  if (!vendor) redirect("/hub");
  return <HubBoostPage userId={vendor.userId} />;
}
