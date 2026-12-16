import type { Metadata } from "next";
import { LogisticsOnboardPage } from "@/components/logistics/LogisticsOnboardPage";

export const metadata: Metadata = {
  title: "Sign up as a logistics firm | Velte",
  description:
    "Register your delivery business on Velte. We verify every logistics provider before it goes live.",
};

// The signup page's "logistics firm" option. Public, no account needed: the
// application is reviewed by Velte before anything goes live.
export default function Page() {
  return <LogisticsOnboardPage publicMode backHref="/auth/signup" />;
}
