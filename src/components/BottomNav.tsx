"use client";

import { usePathname } from "next/navigation";
import { HubLink } from "@/components/hub/HubLink";
import {
  badgeLabel,
  usePendingBuyerRequests,
} from "@/hooks/usePendingBuyerRequests";
import { hideMobileBottomNav } from "@/lib/mobileBottomNav";
import { cn } from "@/lib/utils";
import { useBuyerStore } from "@/store/buyerStore";
import { useCartStore } from "@/store/cartStore";
import { useUserStore } from "@/store/userStore";
import {
  BriefcaseIcon,
  CalendarIcon,
  ClipboardListIcon,
  CreditCardIcon,
  FeedIcon,
  LayoutGridIcon,
  MessageSquareIcon,
  PlusCircleIcon,
  ShoppingCartIcon,
  TruckIcon,
  WalletIcon,
  WrenchIcon,
} from "@/components/icons/hero";

type NavItem = {
  label: string;
  href?: string;
  onClick?: () => void;
  active: boolean;
  id: string;
  icon: React.ReactNode;
  badge?: number;
  /** Dot badge (e.g. unread notifications) instead of a count. */
  dot?: boolean;
};

/**
 * Signed-in bottom nav for every app page except marketing/auth/legal.
 * Vendor → dashboard tools, phones only (desktop uses the sidebar).
 * Buyer → Hub, Cart, Orders, Requests, Plans, Services, Gigs & Jobs, Billing,
 * at every width (2026-12-04: the buyer layout has no sidebar).
 *
 * Href items are HubLinks, so a plain click prefetches the destination
 * under the progress bar. The root layout mounts that provider around this
 * bar; the shells mount their own for the links inside the page.
 */
export default function BottomNav() {
  const pathname = usePathname();
  const pendingRequests = usePendingBuyerRequests();
  const user = useUserStore((s) => s.user);
  const buyer = useBuyerStore((s) => s.buyer);
  const cartCount = useCartStore((s) =>
    s.items.reduce((sum, item) => sum + item.quantity, 0),
  );
  const openCart = useCartStore((s) => s.openDrawer);

  if (hideMobileBottomNav(pathname)) return null;
  if (!user && !buyer) return null;

  // A vendor session wins, same as everywhere else: they keep the sidebar
  // on desktop, so their bar stays phone-only.
  const buyerOnly = Boolean(buyer) && !user;

  const items: NavItem[] = user
    ? [
        {
          label: "Listings",
          href: "/products",
          icon: <LayoutGridIcon size={20} />,
          active:
            (pathname === "/products" || pathname.startsWith("/products/")) &&
            pathname !== "/products/add",
          id: "my-listings-mobile",
        },
        {
          label: "Add",
          href: "/products/add",
          icon: <PlusCircleIcon size={20} />,
          active: pathname === "/products/add",
          id: "add-listing-mobile",
        },
        {
          label: "Wallet",
          href: "/wallet",
          icon: <WalletIcon size={20} />,
          active: pathname.startsWith("/wallet"),
          id: "wallet-mobile",
        },
        {
          label: "Requests",
          href: "/buyer-requests",
          icon: <MessageSquareIcon size={20} />,
          active: pathname.startsWith("/buyer-requests"),
          id: "buyer-requests-mobile",
          badge: pendingRequests,
        },
        {
          label: "Orders",
          href: "/orders",
          icon: <TruckIcon size={20} />,
          active: pathname.startsWith("/orders"),
          id: "orders-mobile",
        },
      ]
    : [
        {
          label: "Hub",
          href: "/hub",
          icon: <FeedIcon size={20} />,
          active: pathname === "/hub" || pathname.startsWith("/hub/"),
          id: "buyer-hub-mobile",
        },
        {
          label: "Cart",
          onClick: openCart,
          icon: <ShoppingCartIcon size={20} />,
          active: false,
          id: "buyer-cart-mobile",
          badge: cartCount > 0 ? cartCount : undefined,
        },
        {
          label: "Orders",
          href: "/orders",
          icon: <TruckIcon size={20} />,
          active: pathname.startsWith("/orders"),
          id: "buyer-orders-mobile",
        },
        {
          label: "Requests",
          href: "/requests",
          icon: <ClipboardListIcon size={20} />,
          active: pathname.startsWith("/requests"),
          id: "buyer-requests-mobile",
        },
        {
          label: "Plans",
          href: "/shopping-plan",
          icon: <CalendarIcon size={20} />,
          active: pathname.startsWith("/shopping-plan"),
          id: "buyer-plans-mobile",
        },
        {
          label: "Services",
          href: "/services",
          icon: <WrenchIcon size={20} />,
          active: pathname.startsWith("/services"),
          id: "buyer-services-mobile",
        },
        {
          label: "Gigs & Jobs",
          href: "/gigs-jobs",
          icon: <BriefcaseIcon size={20} />,
          active:
            pathname === "/gigs-jobs" ||
            pathname.startsWith("/gigs-jobs/") ||
            pathname === "/opportunities" ||
            pathname.startsWith("/opportunities/"),
          id: "buyer-opportunities-mobile",
        },
        {
          label: "Billing",
          href: "/pricing?for=buyers",
          icon: <CreditCardIcon size={20} />,
          active: pathname.startsWith("/pricing"),
          id: "buyer-billing-mobile",
        },
      ];

  return (
    <nav
      aria-label={buyerOnly ? "Buyer navigation" : "Mobile navigation"}
      className={cn(
        "fixed bottom-0 left-0 right-0 z-40 bg-surface/95 dark:bg-surface/95 backdrop-blur-md border-t border-gray-200 dark:border-white/10 shadow-lg pb-[env(safe-area-inset-bottom)]",
        !buyerOnly && "md:hidden",
      )}
    >
      <div
        className={cn(
          "flex items-center px-1 py-1",
          buyerOnly ? "w-full justify-evenly" : "justify-around",
        )}
      >
        {items.map((item) => {
          const className = cn(
            "flex flex-col items-center gap-0.5 py-1 rounded-lg",
            buyerOnly
              ? "min-w-0 flex-1 px-0.5"
              : "shrink-0 px-2.5 min-w-[56px]",
            item.active
              ? "text-orange-500 font-semibold"
              : "text-gray-500 dark:text-ink/60",
          );

          const content = (
            <>
              <span className="relative">
                {item.icon}
                {item.badge ? (
                  <span
                    aria-label={`${item.badge} waiting`}
                    className="absolute -right-2.5 -top-1.5 min-w-[18px] rounded-full bg-orange-500 px-1 py-0.5 text-center text-[10px] font-bold leading-none text-white ring-2 ring-surface"
                  >
                    {badgeLabel(item.badge)}
                  </span>
                ) : null}
                {item.dot && !item.badge ? (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-surface" />
                ) : null}
              </span>
              <span
                className={cn(
                  "text-[10px] font-medium",
                  buyerOnly && "w-full truncate text-center",
                )}
              >
                {item.label}
              </span>
            </>
          );

          if (item.onClick) {
            return (
              <button
                key={item.id}
                id={item.id}
                type="button"
                onClick={item.onClick}
                className={className}
              >
                {content}
              </button>
            );
          }

          return (
            <HubLink
              key={item.id}
              id={item.id}
              href={item.href!}
              className={className}
            >
              {content}
            </HubLink>
          );
        })}
      </div>
    </nav>
  );
}
