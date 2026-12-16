import { BuyerShell } from "@/components/buyer/BuyerShell";
import { CreditsModalProvider } from "@/components/credits/CreditsModal";
import { IdentitySessionSync } from "@/components/chat/IdentitySessionSync";
import { HubHeader } from "@/components/hub/HubHeader";
import { HubNotificationsSync } from "@/components/hub/HubNotificationsSync";
import { NavigationProgressProvider } from "@/components/hub/HubNavigationProgressContext";
import { getViewerKind } from "@/lib/server/viewer";

// Shared Hub shell. The page chooses the vendor business view or the buyer
// directory, and so does this layout (2026-12-03): a signed-in buyer gets the
// buyer shell — header + navigation rail, the Hub as their home — while a
// vendor or a guest gets the plain header-only shell as before.
// Ask Velte is the way into chat. NavigationProgressProvider prefetches
// each Hub route's data before push — same pattern as /chat and the
// dashboard. Mobile BottomNav is mounted once in the root layout.
export default async function HubLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await getViewerKind();
  if (viewer === "buyer") return <BuyerShell>{children}</BuyerShell>;

  return (
    <CreditsModalProvider>
      <NavigationProgressProvider>
        <IdentitySessionSync />
        <HubNotificationsSync />
        <div className="min-h-dvh bg-canvas overflow-x-clip flex flex-col">
          <HubHeader />
          <main className="w-full flex-1 pb-14 md:pb-0">{children}</main>
        </div>
      </NavigationProgressProvider>
    </CreditsModalProvider>
  );
}
