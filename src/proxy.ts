// proxy.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

import { clearSessionCookies } from "@/lib/server/clearSessionCookies";
import { isPublicProductSlug as isProductSlugSegment } from "@/lib/publicProductSlug";

// Infra/utility routes — always accessible, full stop, regardless of auth
// state. Not "public pages" in the sense the other lists below are about.
const alwaysPublicRoutes = [
  "/_next",
  "/favicon.ico",
  "/site.webmanifest",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/payment/callback",
  "/cart/callback",
  "/s", // branded short-link redirector (see src/app/s/[code]/route.ts)
  // Where the client sends everyone when the session API answers 503 (see
  // lib/serviceUnavailable.ts). It must open for signed-in and signed-out
  // visitors alike and must never redirect — the login wall would bounce a
  // visitor to /auth/login, whose own session check would send them straight
  // back here.
  "/service-unavailable",
  // The "Chat on WhatsApp" redirect (src/app/api/chat/route.ts) — same
  // shape as /s above (a real link meant for direct navigation, not a JS
  // fetch call), but under /api, so without this it also falls through to
  // the protected-dashboard-route branch at the bottom of this file and
  // sends every anonymous buyer to /auth/login instead of WhatsApp. Must
  // work for a buyer with NO session at all, same as search itself.
  "/api/chat",
  // BYOL onboarding for a logistics company with NO Velte account: it opens
  // the link in an invitation email. The page authenticates by an unguessable
  // token in the URL, not a session, and a login wall would strand it on
  // /auth/login. The API prefix carries the token lookup and the application
  // submission; every route under it that needs a session (naming a rider,
  // inviting a company) checks it itself and answers 401.
  "/logistics/join",
  "/api/logistics-providers",
  // The logistics firm's own screens (Phase 0B). A firm is a third account
  // type on its own cookie (logistics_auth_token), so it has neither a vendor
  // nor a buyer session and the login wall below would send it to
  // /auth/login. `setup` authenticates by the one-time token in its URL,
  // `login` by the form, and the portal pages (dashboard, jobs, coverage,
  // payout) check the firm session themselves (GET /api/logistics-auth/me, in
  // LogisticsShell) and send a missing one to /logistics/login.
  "/logistics/login",
  "/logistics/setup",
  "/logistics/dashboard",
  "/logistics/jobs",
  "/logistics/coverage",
  "/logistics/payout",
];

// Genuinely public PAGES that stay viewable even by a logged-in user — each
// for its own concrete reason, not just "it's public":
//  - /store and /track are public-facing pages with their own separate
//    access model (a store handle, a tracking key) — a logged-in vendor
//    checking another store, or their own tracking link, is normal.
//  - /privacy and /terms are reference documents linked FROM INSIDE the
//    authenticated app itself (the wallet top-up / funding-method modals'
//    "Privacy Policy" link, opened in a new tab) — blocking these would
//    break that existing link.
//  - /chat and /marketplace are the deliberate "Buy on Velte" hand-offs
//    (see Header.tsx's own comment) letting a logged-in VENDOR use the
//    buyer-facing search/browse themselves — blocking either would remove
//    a real, intentional feature. /chat's route history: /search → /velux
//    (renamed to match the AI's own persona name at the time) → /chat
//    (2026-08-16, once that persona — "Velux" — was retired for colliding
//    with the real Velux trademark; see chat/page.tsx's own comment).
//  - /updates is what a super-admin broadcast SMS links a vendor to (see
//    velte-super-admin's BroadcastMessageView.vue) — almost always opened
//    by an already-logged-in vendor on their phone. Putting it in
//    marketingRoutes below would bounce that vendor straight to their
//    dashboard instead of showing the notice, defeating the whole point.
const publicRegardlessOfAuth = [
  "/store",
  "/track",
  "/privacy",
  "/terms",
  "/chat",
  "/marketplace",
  // Shared Hub. A vendor session sees the vendor page; a buyer session
  // sees the directory. Not a dashboard id, so it must not fall through
  // to the /:id branch.
  "/hub",
  "/updates",
  "/pricing",
  // The installed PWA's entry point (2026-08-29, see app/launch/page.tsx).
  // MUST be listed here: it is a single-segment path, so without this it
  // falls all the way through to the "/:id" branch at the bottom — a
  // logged-out buyer would be bounced to /auth/login (a login wall on app
  // open, for people who have no vendor account at all) and a vendor would
  // be redirected to /products before the route could decide anything.
  "/launch",
  // No /plans entry since 2026-08-31: buyer plans became a full-screen modal
  // inside /chat (components/credits/CreditsModal.tsx) and the route was deleted,
  // so there is nothing left here to make public. /chat above already covers
  // every surface that can open it. Not to be confused with /pricing, which
  // is the vendor-facing pay-per-lead page and stays a marketing route.
  // No /buyer/auth entry anymore (2026-08-18) — there's no buyer-facing
  // page tree left at all. A buyer's only touchpoint is the inline
  // phone+OTP capture inside /chat itself (already covered by the /chat
  // entry above), verified via its own separate buyer_auth_token cookie
  // (requireBuyerAuth in the BFF layer) — this middleware never needs to
  // know about it.
];

// Pages a signed-out visitor may still open. Everything else in the app
// (Hub, chat, store, marketplace, dashboard) goes to /auth/login.
const loggedOutAllowedRoutes = [
  "/about",
  "/auth",
  "/blog",
  "/careers",
  "/contact",
  "/faq",
  "/welcome",
  "/how-it-works",
  "/join",
  "/privacy",
  "/terms",
  "/pricing",
];

function isLoggedOutAllowed(pathname: string): boolean {
  if (pathname === "/") return true;
  return loggedOutAllowedRoutes.some((route) =>
    matchesRoutePrefix(pathname, route),
  );
}

// Marketing/onboarding pages — meant for a prospective or logged-out
// visitor. A genuinely logged-in user landing here (via back-navigation, a
// bookmark, or typing the URL directly) is bounced straight to their
// dashboard instead of being shown the page at all.
const marketingRoutes = [
  "/about",
  "/auth",
  "/blog",
  "/careers",
  "/contact",
  "/faq",
  "/welcome",
  // How It Works (2026-08-16) — same treatment as /about/pricing/faq: pure
  // explanatory content for a prospective visitor. Was missing from every
  // list here entirely, which meant it fell through to the "protected
  // dashboard route" branch at the bottom and redirected straight to
  // /auth/login for anyone without a session — i.e. everyone.
  "/how-it-works",
  // The unified "Join Velte" chooser (2026-08-14) — same treatment as
  // /auth: a logged-in vendor lands on their dashboard instead, a
  // logged-out visitor picks Buyer or Business from here.
  "/join",
];

const VENDOR_COOKIE = "auth_token";
const BUYER_COOKIE = "buyer_auth_token";

function matchesRoutePrefix(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

async function readSessions(request: NextRequest) {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
  const vendorToken = request.cookies.get(VENDOR_COOKIE)?.value;
  const buyerToken = request.cookies.get(BUYER_COOKIE)?.value;
  let userId: string | null = null;
  let buyerId: string | null = null;
  const dead: string[] = [];

  if (vendorToken) {
    try {
      const { payload } = await jwtVerify(vendorToken, secret);
      userId = (payload.userId as string) || null;
      if (!userId) dead.push(VENDOR_COOKIE);
    } catch {
      dead.push(VENDOR_COOKIE);
    }
  }

  if (buyerToken) {
    try {
      const { payload } = await jwtVerify(buyerToken, secret);
      if (payload.type === "buyer" && typeof payload.buyerId === "string") {
        buyerId = payload.buyerId;
      } else {
        dead.push(BUYER_COOKIE);
      }
    } catch {
      dead.push(BUYER_COOKIE);
    }
  }

  return { userId, buyerId, dead };
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const CSRF_EXEMPT_PREFIXES = ["/api/whatsapp/webhook", "/api/internal"];

function isAllowedApiOrigin(request: NextRequest): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return false;
  }

  const host = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    request.nextUrl.host
  )
    .split(",")[0]
    .trim()
    .toLowerCase();

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return originHost === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      return refererHost === host;
    } catch {
      return false;
    }
  }

  // Allow non-browser / server-to-server calls without Origin/Referer when no
  // browser session cookie is attached (e.g. internal health checks/webhooks).
  const hasSessionCookie =
    Boolean(request.cookies.get(VENDOR_COOKIE)?.value) ||
    Boolean(request.cookies.get(BUYER_COOKIE)?.value);
  return !hasSessionCookie;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 🚫 Block direct browser navigation to API routes.
  // Real app calls go through fetch() (Sec-Fetch-Dest: empty / Sec-Fetch-Mode: cors|same-origin).
  // Pasting an /api URL into the address bar is a top-level navigation
  // (Sec-Fetch-Dest: document) — forbid those so the endpoint can't be loaded directly.
  //
  // /api/chat is the ONE deliberate exception (found live: every "Chat on
  // WhatsApp" CTA 403'd here). It's not called from JS at all — buildChatLink
  // (src/lib/chatLink.ts) renders it as a real `<a href="/api/chat?...">`,
  // target="_blank", specifically so it survives as an ordinary link with no
  // JS required (see that route's own header comment) — which makes it a
  // genuine top-level navigation by design, not the thing this block exists
  // to stop. Blocking it here meant every WhatsApp handoff in the app 403'd
  // as soon as this rule shipped.
  if (pathname.startsWith("/api") && pathname !== "/api/chat") {
    const dest = request.headers.get("sec-fetch-dest");
    const mode = request.headers.get("sec-fetch-mode");
    if (dest === "document" || mode === "navigate") {
      return new NextResponse("Forbidden", {
        status: 403,
        headers: { "content-type": "text/plain" },
      });
    }

    // 🛡️ CSRF protection: verify same-origin on state-changing API requests.
    if (
      MUTATING_METHODS.has(request.method.toUpperCase()) &&
      !CSRF_EXEMPT_PREFIXES.some((prefix) =>
        matchesRoutePrefix(pathname, prefix),
      ) &&
      !isAllowedApiOrigin(request)
    ) {
      return NextResponse.json(
        { error: "Cross-origin request blocked." },
        { status: 403 },
      );
    }

    // Leave the cookie alone on fetch(). A page navigation is what notices
    // an expired session and sends the person home; clearing it here first
    // would make the next click look like a guest and leave them on the page.
    return NextResponse.next();
  }

  // ✅ Allow all static assets (images, etc.) – no authentication needed
  if (/\.(png|jpg|jpeg|gif|webp|svg|ico|manifest)$/i.test(pathname)) {
    return NextResponse.next();
  }

  // Callbacks, the short-link redirector, and /api/chat must keep working
  // even when a session has died — clearing the cookie here is enough, and
  // a redirect would swallow the Paystack return or the WhatsApp handoff.
  if (alwaysPublicRoutes.some((route) => matchesRoutePrefix(pathname, route))) {
    const { dead } = await readSessions(request);
    return clearSessionCookies(NextResponse.next(), dead);
  }

  const { userId, buyerId, dead } = await readSessions(request);
  const pass = (response: NextResponse) => clearSessionCookies(response, dead);

  // A cookie was presented and none of it still verifies. That is a logged-in
  // session that has expired (or been tampered with). Drop it and send the
  // person to sign in, unless they are already on a page that stays open
  // without an account.
  if (dead.length > 0 && !userId && !buyerId && !isLoggedOutAllowed(pathname)) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set(
      "redirect",
      pathname + (request.nextUrl.search || ""),
    );
    return pass(NextResponse.redirect(loginUrl));
  }

  // No session at all. The marketing site stays reachable. Any app screen
  // (Hub, chat, a store, the marketplace, the dashboard) requires a sign-in.
  if (!userId && !buyerId && !isLoggedOutAllowed(pathname)) {
    const loginUrl = new URL("/auth/login", request.url);
    const next = pathname + (request.nextUrl.search || "");
    if (next !== "/auth/login") {
      loginUrl.searchParams.set("redirect", next);
    }
    return pass(NextResponse.redirect(loginUrl));
  }

  // Single product URLs (canonical /{slug} or direct /p/{slug|id}).
  // Viewing a single product is NOT a public page — public users must not have access.
  // The proxy redirects unauthenticated users to the login page with a return redirect.
  {
    const segs = pathname.split("/").filter(Boolean);

    // Single product slug: /{slug}
    if (segs.length === 1 && isProductSlugSegment(segs[0])) {
      if (!userId && !buyerId) {
        const loginUrl = new URL("/auth/login", request.url);
        loginUrl.searchParams.set(
          "redirect",
          pathname + (request.nextUrl.search || ""),
        );
        return pass(NextResponse.redirect(loginUrl));
      }
      const url = request.nextUrl.clone();
      url.pathname = `/p/${segs[0]}`;
      return pass(NextResponse.rewrite(url));
    }

    // Direct /p/... hits (e.g. /p/{slug} or /p/{id})
    if (segs.length >= 1 && segs[0] === "p") {
      if (!userId && !buyerId) {
        const target =
          segs.length === 2 && isProductSlugSegment(segs[1])
            ? `/${segs[1]}`
            : pathname;
        const loginUrl = new URL("/auth/login", request.url);
        loginUrl.searchParams.set(
          "redirect",
          target + (request.nextUrl.search || ""),
        );
        return pass(NextResponse.redirect(loginUrl));
      }

      // If logged in and hitting /p/{slug}, bounce to the canonical /{slug}
      if (segs.length === 2 && isProductSlugSegment(segs[1])) {
        const canonicalUrl = new URL(`/${segs[1]}`, request.url);
        canonicalUrl.search = request.nextUrl.search;
        return pass(NextResponse.redirect(canonicalUrl));
      }
    }
  }

  if (
    publicRegardlessOfAuth.some((route) => matchesRoutePrefix(pathname, route))
  ) {
    return pass(NextResponse.next());
  }

  const token = request.cookies.get(VENDOR_COOKIE)?.value;

  // A genuinely logged-in user gets bounced to their dashboard instead of
  // ever seeing a marketing/onboarding page.
  if (
    marketingRoutes.some(
      (route) => matchesRoutePrefix(pathname, route) && route !== "/",
    )
  ) {
    if (userId) {
      return pass(NextResponse.redirect(new URL("/wallet", request.url)));
    }
    return pass(NextResponse.next());
  }

  // If user visits "/" without a valid session, allow the landing page —
  // UNLESS this is the installed PWA launching (manifest start_url is
  // "/?source=pwa", see site.webmanifest): redirect server-side, before any
  // HTML ships, straight to /welcome instead of the marketing homepage.
  if (pathname === "/") {
    if (!userId) {
      // A signed-in buyer's home is the Hub — checked before the PWA branch
      // so an app installed with the old `/?source=pwa` start_url still
      // opens on it instead of bouncing through the login page.
      if (buyerId) {
        return pass(NextResponse.redirect(new URL("/hub", request.url)));
      }
      if (request.nextUrl.searchParams.get("source") === "pwa") {
        return pass(NextResponse.redirect(new URL("/auth/login", request.url)));
      }
      return pass(NextResponse.next());
    }
    // Logged-in vendor visits "/" -> default route is /wallet
    return pass(NextResponse.redirect(new URL("/wallet", request.url)));
  }

  // Break path into segments
  const segments = pathname.split("/").filter(Boolean);

  // Legacy /:id/path -> redirect to clean URL without the :id
  const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;
  if (segments.length >= 1 && OBJECT_ID_RE.test(segments[0])) {
    const subPath = segments.slice(1).join("/");
    const destination = subPath ? `/${subPath}` : "/";
    return pass(NextResponse.redirect(new URL(destination, request.url)));
  }

  // Protected dashboard routes
  const dashboardRoutes = [
    "/products",
    "/wallet",
    "/opportunities",
    "/gigs-jobs",
    "/orders",
    "/settings",
    "/reports",
    "/referrals",
    "/buyer-requests",
    "/notifications",
  ];

  const isDashboardRoute = dashboardRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  // These three URLs are shared: a vendor session gets the dashboard page, a
  // buyer-only session gets the buyer's own page at the same address (the
  // route group's layout and each page pick by cookie). Exact paths only — a
  // buyer has no sub-pages under them.
  const buyerSharedRoutes = [
    "/orders",
    "/referrals",
    "/notifications",
    "/opportunities",
    "/gigs-jobs",
  ];
  const buyerJobPage =
    pathname.startsWith("/gigs-jobs/jobs/") &&
    pathname.length > "/gigs-jobs/jobs/".length;
  if (
    !userId &&
    buyerId &&
    (buyerSharedRoutes.includes(pathname) || buyerJobPage)
  ) {
    return pass(NextResponse.next());
  }

  if (isDashboardRoute) {
    if (!token) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return pass(NextResponse.redirect(loginUrl));
    }
    if (!userId) {
      const dest = buyerId ? "/hub" : "/";
      return pass(NextResponse.redirect(new URL(dest, request.url)));
    }
    const response = NextResponse.next();
    response.headers.set("x-user-id", userId);
    return pass(response);
  }

  const response = NextResponse.next();
  if (userId) {
    response.headers.set("x-user-id", userId);
  }
  return pass(response);
}

export { proxy as middleware };
export default proxy;
