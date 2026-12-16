import { LogisticsShell } from "@/components/logistics/portal/LogisticsShell";

// Everything a signed-in logistics firm sees shares this workspace: the
// session gate, the navigation, the badges. Sign-in, setup and the public
// invitation pages sit outside this group and never get it.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <LogisticsShell>{children}</LogisticsShell>;
}
