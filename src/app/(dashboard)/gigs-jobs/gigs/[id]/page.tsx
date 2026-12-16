import type { Metadata } from "next";

import { VendorGigDetailPage } from "@/components/opportunities/VendorGigDetailPage";

export const metadata: Metadata = {
  title: "Gig Details | Velte",
  description:
    "View gig details, applicant proposals, and approve submitted proof of work.",
};

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  return <VendorGigDetailPage id={id} />;
}
