import { BuyerShell } from "@/components/buyer/BuyerShell";
import DashboardRootLayout from "@/components/dashboard/DashboardRootLayout";
import { getViewerKind } from "@/lib/server/viewer";

// One layout, two shells (2026-12-03). The pages in this group share URLs
// between vendors and buyers (`/orders`, `/notifications`, `/referrals`) and
// the buyer-only pages (`/requests`, `/services`, `/shopping-plan`,
// `/community`) live here too. The session cookie decides which shell wraps
// them: a vendor session gets the dashboard, a buyer-only session gets the
// buyer shell. Vendor wins when both are present — the same rule `/hub` uses.
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await getViewerKind();
  if (viewer === "buyer") return <BuyerShell>{children}</BuyerShell>;
  return <DashboardRootLayout>{children}</DashboardRootLayout>;
}
