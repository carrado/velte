import DashboardRootLayout from "@/components/dashboard/DashboardRootLayout";

// One layout for both roles. Header and Sidebar switch their navigation on
// the user's activeRole, so buyers and vendors share the same shell.
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardRootLayout>{children}</DashboardRootLayout>;
}
