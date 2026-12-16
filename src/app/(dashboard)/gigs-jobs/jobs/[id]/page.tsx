import type { Metadata } from "next";

import { BuyerHubGate } from "@/components/hub/BuyerHubGate";
import { BuyerJobDetailPage } from "@/components/hub/BuyerJobDetailPage";
import { VendorJobDetailPage } from "@/components/opportunities/VendorJobDetailPage";
import { getViewerKind } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "Job | Velte",
  description: "Read a job and send your CV to the business.",
};

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const viewer = await getViewerKind();
  if (viewer === "vendor") return <VendorJobDetailPage id={id} />;
  if (viewer === "guest") return <BuyerHubGate />;
  return <BuyerJobDetailPage id={id} />;
}
