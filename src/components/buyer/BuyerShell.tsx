"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

import { NavigationProgressProvider as ChatNavigationProgressProvider } from "@/components/chat/ChatNavigationProgressContext";
import { IdentitySessionSync } from "@/components/chat/IdentitySessionSync";
import { CreditsModalProvider } from "@/components/credits/CreditsModal";
import { HubHeader } from "@/components/hub/HubHeader";
import { NavigationProgressProvider as HubNavigationProgressProvider } from "@/components/hub/HubNavigationProgressContext";
import { HubNotificationsSync } from "@/components/hub/HubNotificationsSync";

// The buyer's app shell (2026-12-03): HubHeader across the top and the same
// bottom nav at every width — no side rail, on desktop or on a phone. The
// Hub is home. /chat is the AI search thread and keeps its own shell; the
// bottom nav still shows there.
//
// Two navigation-progress providers on purpose. The header, the Hub and
// product links navigate through the Hub's instance; the buyer pages that
// moved out of /chat (requests, notifications, shopping plans…) navigate
// through the chat instance, whose prefetch map already knows those routes.
// Each only ever draws a bar for its own navigate().
//
// `main` is the one scroll container. The Hub flows inside it, while the
// pages that came from /chat are `h-full overflow-y-auto` and scroll
// themselves — both work under a flex child that has a definite height.
// The bottom margin is the fixed buyer nav (plus the home-indicator inset),
// so the scrollbar ends above that bar instead of running underneath it.
export function BuyerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <CreditsModalProvider>
      <HubNavigationProgressProvider>
        <ChatNavigationProgressProvider>
          <IdentitySessionSync />
          <HubNotificationsSync />
          <div className="flex flex-col h-dvh bg-canvas overflow-hidden">
            <HubHeader />
            <div className="flex flex-1 min-h-0 overflow-hidden">
              <main
                ref={mainRef}
                className="mb-[calc(3.5rem+env(safe-area-inset-bottom))] flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-clip"
              >
                {children}
              </main>
            </div>
          </div>
        </ChatNavigationProgressProvider>
      </HubNavigationProgressProvider>
    </CreditsModalProvider>
  );
}
