import type { Metadata } from "next";
import { LogisticsJobDetailPage } from "@/components/logistics/portal/LogisticsJobDetailPage";

export const metadata: Metadata = {
  title: "Delivery job | Velte",
  robots: { index: false, follow: false },
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LogisticsJobDetailPage id={id} />;
}
