import type { Metadata } from "next";
import { LogisticsCoveragePage } from "@/components/logistics/portal/LogisticsCoveragePage";

export const metadata: Metadata = {
  title: "Coverage & fleet | Velte",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <LogisticsCoveragePage />;
}
