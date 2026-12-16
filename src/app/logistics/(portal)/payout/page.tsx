import type { Metadata } from "next";
import { LogisticsPayoutPage } from "@/components/logistics/portal/LogisticsPayoutPage";

export const metadata: Metadata = {
  title: "Payouts | Velte",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <LogisticsPayoutPage />;
}
