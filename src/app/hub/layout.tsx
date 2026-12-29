import DashboardRootLayout from "@/components/dashboard/DashboardRootLayout";

// Shares the dashboard shell with (dashboard). Header and Sidebar pick their
// navigation by activeRole.
export default async function HubLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardRootLayout>{children}</DashboardRootLayout>;
}
