import type { Metadata } from "next";
import { LogisticsOverviewPage } from "@/components/logistics/portal/LogisticsOverviewPage";

export const metadata: Metadata = {
  title: "Logistics overview | Velte",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <LogisticsOverviewPage />;
}
