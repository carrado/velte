import { categoriesApi } from "@/services/products";
import { queryKeys } from "@/lib/query-keys";
import { isPublicProductSlug } from "@/lib/publicProductSlug";
import {
  fetchBuyerSponsoredAdverts,
  fetchHubAdverts,
  fetchHubAnalytics,
  fetchHubBoosts,
  fetchHubCommunity,
  fetchHubContext,
  fetchHubGigs,
  fetchHubHome,
  fetchHubVendors,
  fetchMyBuyerGigs,
} from "@/services/hub";
import { storeApi } from "@/services/store";
import { getPrefetchTasks, type PrefetchTask } from "@/lib/prefetch-routes";
import { fetchNotifications } from "@/services/notifications";
import { fetchMyRequests } from "@/services/buyerRequests";
import { fetchMyBuyerReferrals } from "@/services/referrals";
import { cartApi } from "@/services/cart";
import { fetchMyCasualServices } from "@/services/casualServices";
import { fetchShoppingPlans } from "@/services/shoppingPlan";
import {
  fetchGigDetails,
  fetchJob,
  fetchMyJobs,
  fetchPostedGigs,
} from "@/services/opportunities";
import { useBuyerStore } from "@/store/buyerStore";
import { useUserStore } from "@/store/userStore";

// The /hub tree's prefetch map — same contract as prefetch-routes.ts /
// prefetch-routes-chat.ts: warm the destination's page-blocking queries
// before router.push, so Hub screens land from cache instead of a skeleton.

export function getHubRouteKey(href: string): string {
  const clean = href.split("?")[0].replace(/^\//, "").replace(/\/$/, "");
  return clean;
}

export function normalizeHubHref(href: string): string {
  if (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("#") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:")
  ) {
    return href;
  }
  const clean = href.replace(/^\//, "");
  return `/${clean}`;
}

export function getHubPrefetchTasks(routeKey: string): PrefetchTask[] {
  const isVendor = Boolean(useUserStore.getState().user);
  const isBuyer = Boolean(useBuyerStore.getState().buyer);

  // Public product page (`/{slug}`) — opened from Hub listing cards.
  if (!routeKey.includes("/") && isPublicProductSlug(routeKey)) {
    return [
      {
        queryKey: queryKeys.store.productBySlug(routeKey),
        queryFn: () => storeApi.getPublicProductBySlug(routeKey),
      },
    ];
  }

  // /orders, /notifications and /referrals are shared URLs — the vendor
  // dashboard's pages for a vendor session, the buyer's own for a buyer-only
  // one — so the cache to warm depends on who is signed in.
  if (isBuyer && !isVendor) {
    switch (routeKey) {
      case "orders":
        return [
          {
            queryKey: queryKeys.cart.buyerOrders,
            queryFn: cartApi.listOrders,
          },
        ];
      case "notifications":
        return [{ queryKey: ["notifications"], queryFn: fetchNotifications }];
      case "referrals":
        return [
          {
            queryKey: queryKeys.referrals.buyerMine,
            queryFn: fetchMyBuyerReferrals,
          },
        ];
    }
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

  // One job (gigs-jobs/jobs/:id). Buyer and vendor read the same endpoint
  // into different cache keys, matching the page each of them opens.
  const jobDetailMatch = routeKey.match(
    /^(?:gigs-jobs|opportunities)\/jobs\/([^/]+)$/,
  );
  if (jobDetailMatch) {
    const jobId = jobDetailMatch[1];
    if (isBuyer && !isVendor) {
      return [
        {
          queryKey: queryKeys.opportunities.openJob(jobId),
          queryFn: () => fetchJob(jobId),
        },
      ];
    }
    return [
      {
        queryKey: queryKeys.opportunities.jobDetail(jobId),
        queryFn: () => fetchJob(jobId),
      },
    ];
  }

  switch (routeKey) {
    case "hub":
      if (isVendor) {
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

    case "store":
      if (!isVendor) return [];
      return [
        {
          queryKey: queryKeys.store.mine,
          queryFn: storeApi.getMyStore,
        },
      ];

    case "hub/vendors":
      if (!isBuyer && !isVendor) return [];
      return [
        {
          queryKey: queryKeys.hub.vendors,
          queryFn: fetchHubVendors,
        },
      ];

    case "hub/boost":
      if (!isVendor) return [];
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

    case "hub/advert":
      if (!isVendor) return [];
      return [
        { queryKey: queryKeys.hub.context, queryFn: fetchHubContext },
        {
          queryKey: queryKeys.hub.home("vendor"),
          queryFn: () => fetchHubHome("vendor"),
        },
      ];

    case "hub/analytics":
      if (!isVendor) return [];
      return [
        { queryKey: queryKeys.hub.analytics, queryFn: fetchHubAnalytics },
        {
          queryKey: queryKeys.hub.home("vendor"),
          queryFn: () => fetchHubHome("vendor"),
        },
      ];

    case "hub/community":
      if (!isVendor) return [];
      return [
        { queryKey: queryKeys.hub.community, queryFn: fetchHubCommunity },
        {
          queryKey: queryKeys.hub.home("vendor"),
          queryFn: () => fetchHubHome("vendor"),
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

    case "chat/requests":
    case "requests":
      if (!isBuyer) return [];
      return [
        {
          queryKey: ["buyer", "requests"],
          queryFn: fetchMyRequests,
        },
      ];

    case "chat/notifications":
      return [
        {
          queryKey: ["notifications"],
          queryFn: fetchNotifications,
        },
      ];

    case "chat/orders":
      if (!isBuyer) return [];
      return [
        {
          queryKey: queryKeys.cart.buyerOrders,
          queryFn: cartApi.listOrders,
        },
      ];

    case "chat/referrals":
      if (!isBuyer) return [];
      return [
        {
          queryKey: queryKeys.referrals.buyerMine,
          queryFn: fetchMyBuyerReferrals,
        },
      ];

    case "shopping-plan":
      if (!isBuyer && !isVendor) return [];
      return [
        {
          queryKey: ["shopping-plan", "mine"],
          queryFn: fetchShoppingPlans,
        },
      ];

    case "services":
      if (!isBuyer) return [];
      return [
        {
          queryKey: queryKeys.casualServices.mine,
          queryFn: fetchMyCasualServices,
        },
      ];

    case "gigs-jobs":
    case "opportunities":
      if (isBuyer && !isVendor) {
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
      }
      if (!isVendor) return [];
      return [
        {
          queryKey: queryKeys.opportunities.gigs,
          queryFn: fetchPostedGigs,
        },
        {
          queryKey: queryKeys.opportunities.jobs,
          queryFn: fetchMyJobs,
        },
      ];

    case "pricing":
      return [];

    default:
      return getPrefetchTasks(routeKey);
  }
}
