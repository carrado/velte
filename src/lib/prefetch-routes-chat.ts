import { fetchMyRequests } from "@/services/buyerRequests";
import { fetchNotifications } from "@/services/notifications";
import { cartApi } from "@/services/cart";
import { fetchMyBuyerReferrals } from "@/services/referrals";
import { fetchMyCasualServices } from "@/services/casualServices";
import { fetchGigDetails, fetchJob } from "@/services/opportunities";
import { fetchShoppingPlans } from "@/services/shoppingPlan";
import { queryKeys } from "@/lib/query-keys";
import { categoriesApi } from "@/services/products";
import {
  fetchBuyerSponsoredAdverts,
  fetchHubAdverts,
  fetchHubBoosts,
  fetchHubContext,
  fetchHubGigs,
  fetchHubHome,
  fetchHubVendors,
  fetchMyBuyerGigs,
} from "@/services/hub";
import { useBuyerStore } from "@/store/buyerStore";
import { useUserStore } from "@/store/userStore";
import type { PrefetchTask } from "@/lib/prefetch-routes";

// The /chat tree's own instance of the vendor dashboard's "prefetch the next
// page's data before pushing" pattern (2026-09-11, per explicit request:
// "I want the chat to work like the vendor dashboard"). Kept as its own
// file rather than folded into prefetch-routes.ts — that file's route keys,
// hrefs and userId-prefixing are all specific to the vendor tree, and this
// one answers to a differently-shaped shell (no userId segment, and every
// gated page here also has to behave for a signed-out GUEST, which the
// vendor dashboard never has to consider — see the buyer check below).

export function getChatRouteKey(href: string): string {
  // "/chat" → "", "/orders" → "orders", "/hub/gigs" → "hub/gigs". Since
  // 2026-12-03 the buyer pages live at top-level URLs (the buyer shell), so
  // the path itself is the key; the "chat" root is the only segment stripped
  // (legacy "/chat/requests" still maps to "requests").
  const segments = href.split("?")[0].split("/").filter(Boolean);
  if (segments[0] === "chat") return segments.slice(1).join("/");
  return segments.join("/");
}

// Every route below is buyer-only — a signed-out visitor gets an empty task
// list (never a wasted, guaranteed-401 request), and lands on the
// destination page instantly, where that page's own existing "sign in to
// see this" state renders exactly as it does today. Checked once, here,
// rather than in each case, since the answer is the same everywhere.
export function getChatPrefetchTasks(routeKey: string): PrefetchTask[] {
  // /hub shows the vendor page whenever a vendor session is signed in, so
  // that click has to warm the vendor cache rather than the buyer directory.
  if (routeKey === "hub/boost" && useUserStore.getState().user) {
    return [
      { queryKey: queryKeys.hub.context, queryFn: fetchHubContext },
      {
        queryKey: queryKeys.hub.home("vendor"),
        queryFn: () => fetchHubHome("vendor"),
      },
      { queryKey: queryKeys.hub.boosts, queryFn: fetchHubBoosts },
      {
        queryKey: queryKeys.products.list({ limit: 50 }),
        queryFn: () => categoriesApi.getProducts({ limit: 50 }),
      },
    ];
  }

  if (routeKey === "hub/advert" && useUserStore.getState().user) {
    return [
      { queryKey: queryKeys.hub.context, queryFn: fetchHubContext },
      {
        queryKey: queryKeys.hub.home("vendor"),
        queryFn: () => fetchHubHome("vendor"),
      },
      {
        queryKey: queryKeys.products.list({ limit: 50 }),
        queryFn: () => categoriesApi.getProducts({ limit: 50 }),
      },
    ];
  }

  // One gig detail (gigs-jobs/gigs/:id or opportunities/gigs/:id)
  const gigDetailMatch = routeKey.match(
    /^(?:gigs-jobs|opportunities)\/gigs\/([^/]+)$/,
  );
  if (gigDetailMatch) {
    const gigId = gigDetailMatch[1];
    return [
      {
        queryKey: queryKeys.opportunities.gigDetail(gigId),
        queryFn: () => fetchGigDetails(gigId),
      },
    ];
  }

  const jobDetailMatch = routeKey.match(
    /^(?:gigs-jobs|opportunities)\/jobs\/([^/]+)$/,
  );
  if (jobDetailMatch) {
    const jobId = jobDetailMatch[1];
    const buyerOnly =
      Boolean(useBuyerStore.getState().buyer) && !useUserStore.getState().user;
    return [
      {
        queryKey: buyerOnly
          ? queryKeys.opportunities.openJob(jobId)
          : queryKeys.opportunities.jobDetail(jobId),
        queryFn: () => fetchJob(jobId),
      },
    ];
  }

  if (routeKey === "hub") {
    if (useUserStore.getState().user) {
      return [
        {
          queryKey: queryKeys.hub.home("vendor"),
          queryFn: () => fetchHubHome("vendor"),
        },
      ];
    }
    return [
      {
        queryKey: queryKeys.hub.home("buyer"),
        queryFn: () => fetchHubHome("buyer"),
      },
    ];
  }

  const buyer = useBuyerStore.getState().buyer;
  if (!buyer) return [];

  switch (routeKey) {
    case "requests":
      return [
        {
          queryKey: ["buyer", "requests"],
          queryFn: fetchMyRequests,
        },
      ];
    case "notifications":
      return [
        {
          queryKey: ["notifications"],
          queryFn: fetchNotifications,
        },
      ];
    case "orders":
      return [
        {
          queryKey: queryKeys.cart.buyerOrders,
          queryFn: cartApi.listOrders,
        },
      ];
    case "referrals":
      return [
        {
          queryKey: queryKeys.referrals.buyerMine,
          queryFn: fetchMyBuyerReferrals,
        },
      ];
    case "shopping-plan":
      return [
        {
          queryKey: ["shopping-plan", "mine"],
          queryFn: fetchShoppingPlans,
        },
      ];
    case "gigs-jobs":
    case "opportunities":
      return [
        {
          queryKey: queryKeys.hub.gigs.explore("all", "", "all"),
          queryFn: () =>
            fetchHubGigs({ workMode: "all", search: "", category: "all" }),
        },
        {
          queryKey: queryKeys.hub.gigs.mine,
          queryFn: fetchMyBuyerGigs,
        },
      ];
    case "services":
      return [
        {
          queryKey: queryKeys.casualServices.mine,
          queryFn: fetchMyCasualServices,
        },
      ];
    case "hub":
      return [
        {
          queryKey: queryKeys.hub.home("buyer"),
          queryFn: () => fetchHubHome("buyer"),
        },
      ];
    case "hub/vendors":
      return [
        {
          queryKey: queryKeys.hub.vendors,
          queryFn: fetchHubVendors,
        },
      ];
    case "hub/sponsored-adverts":
    case "hub/my-adverts":
      return [
        {
          queryKey: queryKeys.hub.buyerAdverts,
          queryFn: fetchBuyerSponsoredAdverts,
        },
      ];
    // "" (bare /chat) and anything else this tree doesn't recognise — no
    // page-blocking data to prefetch, same as the vendor config's default.
    default:
      return [];
  }
}

/** Every href in this tree is already an absolute in-app path
 *  ("/chat/requests", "/chat/requests/<id>", …) — nothing to prefix, unlike
 *  the vendor dashboard's userId-aware normalizeDashboardHref. */
export function normalizeChatHref(href: string): string {
  return href;
}
