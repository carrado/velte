import type { Metadata } from "next";
import { LogisticsLoginPage } from "@/components/logistics/LogisticsLoginPage";

export const metadata: Metadata = {
  title: "Logistics sign in | Velte",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <LogisticsLoginPage />;
}
