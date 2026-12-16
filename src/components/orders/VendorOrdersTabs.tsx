"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { OrdersPage } from "@/components/chat/OrdersPage";
import VendorOrdersPage from "@/components/orders/VendorOrdersPage";
import TabBar from "@/components/TabBar";

type OrdersTab = "sales" | "purchases";

const TABS: { key: OrdersTab; label: string }[] = [
  { key: "sales", label: "Orders I received" },
  { key: "purchases", label: "My purchases" },
];

// A vendor can also be a buyer (2026-12-03), so `/orders` has two lists for
// them: the orders customers placed with their store, and the orders they
// placed with other vendors. The tab lives in `?tab=` so a notification can
// deep-link to the right one (buyer-side notifications use
// `/orders?tab=purchases`). Buyer-only sessions never render this — they get
// their own list straight from the page.
export default function VendorOrdersTabs() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab: OrdersTab =
    searchParams.get("tab") === "purchases" ? "purchases" : "sales";

  function select(next: OrdersTab) {
    router.replace(next === "sales" ? pathname : `${pathname}?tab=${next}`, {
      scroll: false,
    });
  }

  return (
    <div className="space-y-4">
      <TabBar tabs={TABS} activeTab={tab} onChange={select} />
      {tab === "sales" ? <VendorOrdersPage /> : <OrdersPage embedded />}
    </div>
  );
}
