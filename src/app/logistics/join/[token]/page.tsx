import type { Metadata } from "next";
import { LogisticsJoinPage } from "@/components/logistics/LogisticsJoinPage";

export const metadata: Metadata = {
  title: "Join Velte as a logistics provider",
  // A private invitation link, never something to index.
  robots: { index: false, follow: false },
};

export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <LogisticsJoinPage token={token} />;
}
