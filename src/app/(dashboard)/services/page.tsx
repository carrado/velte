import type { Metadata } from "next";

import { CasualServicesPage } from "@/components/buyer/CasualServicesPage";

export const metadata: Metadata = {
  title: "Your services · Velte",
  description: "List up to three services you offer on the side.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CasualServicesPage />;
}
