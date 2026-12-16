import type { Metadata } from "next";

import { NotificationsPage as BuyerNotificationsPage } from "@/components/chat/NotificationsPage";
import { NotificationList } from "@/components/notifications/NotificationList";
import { getViewerKind } from "@/lib/server/viewer";

export const metadata: Metadata = {
  title: "Notifications · Velte",
  description: "Answers to your requests, and anything else worth knowing.",
  // One account's own feed — never public, never indexable.
  robots: { index: false, follow: false },
};

// One URL, two views — chosen by session cookie. Both read the same
// owner-keyed API; neither is a copy of the other's UI.
export default async function NotificationsPage() {
  const viewer = await getViewerKind();
  if (viewer === "buyer") return <BuyerNotificationsPage />;

  return (
    <div className="bg-surface rounded-xl overflow-hidden -mx-5 sm:mx-0">
      <NotificationList />
    </div>
  );
}
