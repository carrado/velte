import type { Metadata } from "next";
import { Suspense } from "react";

import { OrdersPage } from "@/components/chat/OrdersPage";
import VendorOrdersTabs from "@/components/orders/VendorOrdersTabs";
import { getViewerKind } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "Orders · Velte",
  robots: { index: false, follow: false },
};

// `/orders` is one URL for both sides. A buyer-only session sees the orders
// they placed. A vendor session sees two tabs — the orders customers placed
// with them, and their own purchases, since a vendor can also be a buyer.
export default async function Page() {
  const viewer = await getViewerKind();
  if (viewer === "buyer") return <OrdersPage />;

  return (
    <Suspense fallback={null}>
      <VendorOrdersTabs />
    </Suspense>
  );
}
