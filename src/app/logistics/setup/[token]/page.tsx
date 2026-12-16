import type { Metadata } from "next";
import { LogisticsSetupPage } from "@/components/logistics/LogisticsSetupPage";

export const metadata: Metadata = {
  title: "Set up your logistics account | Velte",
  // A private one-time link, never something to index.
  robots: { index: false, follow: false },
};

export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <LogisticsSetupPage token={token} />;
}
