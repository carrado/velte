import type { Metadata } from "next";
import { LogisticsJobsPage } from "@/components/logistics/portal/LogisticsJobsPage";

export const metadata: Metadata = {
  title: "Delivery jobs | Velte",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <LogisticsJobsPage />;
}
