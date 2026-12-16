import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { GoogleAnalytics } from "@next/third-parties/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import Providers from "./providers";
import { Toaster } from "sonner";
import ServiceWorkerRegistrar from "@/components/ServiceWorkerRegistrar";
import { StandalonePublicGuard } from "@/components/StandalonePublicGuard";
import ReferralCapture from "@/components/ReferralCapture";
import MetaPixel from "@/components/MetaPixel";
import BlockedAccountModal from "@/components/BlockedAccountModal";
import { CartDrawerHost } from "@/components/cart/CartDrawer";
import BottomNav from "@/components/BottomNav";
import { NavigationProgressProvider as ChatNavigationProgressProvider } from "@/components/chat/ChatNavigationProgressContext";
import { NavigationProgressProvider as HubNavigationProgressProvider } from "@/components/hub/HubNavigationProgressContext";
import { IdentitySessionSync } from "@/components/chat/IdentitySessionSync";
import { CreditsModalProvider } from "@/components/credits/CreditsModal";
import { ThemeProvider } from "@/components/ThemeProvider";
import { THEME_PRE_PAINT_SCRIPT } from "@/lib/theme";

// Swapped from Inter 2026-08-17 — matching buvvo.ng's own choice. The
// `geist` package (Vercel's own, self-hosted — no Google Fonts network
// request) exports pre-built next/font objects, each already wired to its
// own fixed CSS variable (--font-geist-sans / --font-geist-mono — not
// configurable via a `variable:` option the way the old Inter() call took
// one), so globals.css's @theme block points --font-sans/--font-mono at
// those instead of declaring its own. --font-mono previously just
// hardcoded the literal string "Geist Mono" as a fallback stack — it was
// never actually loaded until now.

// iOS launch images (apple-touch-startup-image). iOS ignores the manifest for its
// splash, so each device size needs its own image + media query. Filenames match
// pwa-asset-generator's default `apple-splash-<w>-<h>.png` output (see README/run
// command in the repo) so the generated files drop straight in. Any device not
// matched just falls back to the in-app AppInitOverlay splash — no breakage.
const APPLE_SPLASH_SCREENS: { url: string; media: string }[] = [
  // ── iPhones (portrait) ──
  {
    url: "/splash/apple-splash-1290-2796.png",
    media:
      "(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1179-2556.png",
    media:
      "(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1284-2778.png",
    media:
      "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1170-2532.png",
    media:
      "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1125-2436.png",
    media:
      "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1242-2688.png",
    media:
      "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-828-1792.png",
    media:
      "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1242-2208.png",
    media:
      "(device-width: 414px) and (device-height: 736px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-750-1334.png",
    media:
      "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-640-1136.png",
    media:
      "(device-width: 320px) and (device-height: 568px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  // ── iPads (portrait) ──
  {
    url: "/splash/apple-splash-2048-2732.png",
    media:
      "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1668-2388.png",
    media:
      "(device-width: 834px) and (device-height: 1194px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1668-2224.png",
    media:
      "(device-width: 834px) and (device-height: 1112px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1620-2160.png",
    media:
      "(device-width: 810px) and (device-height: 1080px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
  {
    url: "/splash/apple-splash-1536-2048.png",
    media:
      "(device-width: 768px) and (device-height: 1024px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)",
  },
];

const SITE_URL = "https://velte.ng";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Kept in sync with page.tsx's own homepage override — see that file's
  // comment on why this moved off the old generic "Find anything nearby"
  // (told Google nothing about what kind of site this is, and gave search
  // algorithms nothing to anchor on against "VULTe"/vulte.ng, Polaris
  // Bank's much larger banking platform this name is phonetically close
  // to). This is the fallback for every route that doesn't set its own
  // more specific title (most already do — see the many generateMetadata/
  // `metadata` exports across src/app).
  title: {
    default: "Velte | AI Shopping Assistant & Local Vendor Marketplace Nigeria",
    template: "%s | Velte",
  },
  description:
    "Describe what you need and Velte's AI instantly matches you with real, nearby vendors across Nigeria — products, food, and services. Chat directly with them and get it sorted.",
  keywords: [
    "Velte",
    "product search Nigeria",
    "find vendors near me",
    "AI shopping assistant",
    "local marketplace search",
    "Nigeria vendor marketplace",
    "buy from local vendors Nigeria",
    "online shopping marketplace Nigeria",
  ],
  authors: [{ name: "Velte Technologies", url: SITE_URL }],
  creator: "Velte Technologies",
  publisher: "Velte Technologies",
  alternates: {
    canonical: "/",
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    title: "Velte | AI Shopping Assistant & Local Vendor Marketplace Nigeria",
    description:
      "Describe what you need and Velte's AI instantly matches you with real, nearby vendors across Nigeria — products, food, and services. Chat directly with them and get it sorted.",
    url: SITE_URL,
    siteName: "Velte",
    // No dedicated 1200×630 social banner exists yet — the logo at least
    // resolves to something real instead of a 404'ing placeholder path.
    // Replace with a proper share image when one's designed.
    images: [
      {
        url: "/velte_manifest.png",
        width: 1000,
        height: 1000,
        alt: "Velte",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Velte | AI Shopping Assistant & Local Vendor Marketplace Nigeria",
    description:
      "Describe what you need and Velte's AI instantly matches you with real, nearby vendors across Nigeria — products, food, and services. Chat directly with them and get it sorted.",
    images: ["/velte_manifest.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [{ url: "/velte_manifest.png", type: "image/png" }],
    shortcut: "/velte_manifest.png",
    apple: "/velte_manifest.png",
  },
  manifest: "/site.webmanifest",
  // Launch standalone (no browser chrome) and use a translucent iOS status bar so
  // the app content runs edge-to-edge behind it — the native-app feel.
  appleWebApp: {
    capable: true,
    title: "Velte",
    statusBarStyle: "black-translucent",
    startupImage: APPLE_SPLASH_SCREENS,
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

// Black theme color so the OS chrome / PWA splash strip matches the dark launch
// experience (never the old whitish light-mode value) + viewport-fit:cover so
// env(safe-area-inset-*) is populated on notched devices.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // resizes-content: on-screen keyboard shrinks the layout viewport itself
  // (so 100dvh containers reflow), instead of the default resizes-visual
  // where the keyboard overlays a full-height layout and the browser just
  // scrolls the visual viewport — that scroll is what was pushing the
  // header off the top and the search input off the bottom on mobile.
  interactiveWidget: "resizes-content",
  themeColor: "#000000",
};

// Blocks the installed PWA from ever painting a marketing page. Runs before
// React, before hydration, before anything is drawn. Deliberately tiny and
// dependency-free — it is inlined into every HTML response.
//
// Wrapped in try/catch because matchMedia can throw in exotic embedded
// webviews, and a crash here would take the whole document down with it. A
// failure just means the React guard handles it a beat later, with a flash.
const PRE_PAINT_STANDALONE_GUARD = `try{
var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
if (standalone) {
  var p = location.pathname;
  var blocked = ["/about","/blog","/careers","/contact","/faq","/how-it-works","/join","/pricing"];
  var hit = p === "/";
  for (var i = 0; i < blocked.length && !hit; i++) {
    if (p === blocked[i] || p.indexOf(blocked[i] + "/") === 0) hit = true;
  }
  if (hit) location.replace("/auth/login");
}
}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        "font-sans antialiased",
        GeistSans.variable,
        GeistMono.variable,
      )}
      // The theme script below adds/removes `class="dark"` and sets
      // `data-theme`/`color-scheme` on this element before React hydrates, so
      // the server's markup and the live DOM legitimately differ here. This
      // suppresses the warning for THIS element's attributes only — it does
      // not extend to the tree inside it.
      suppressHydrationWarning
    >
      <head>
        {/* Theme, before the first paint (2026-09-10) — in <head> rather than
            <body> so it runs before any of the page renders, not after the
            first chunk of markup has already been laid out. The server cannot
            know this browser's theme (preference in localStorage, device
            setting readable only on the client), so without this every load
            would paint the LIGHT app and snap to dark on hydration. See
            lib/theme.ts for why it's written as a tiny inline try/catch. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_PRE_PAINT_SCRIPT }} />
      </head>
      <body>
        {/* Runs synchronously during HTML parsing, BEFORE anything paints —
            same pre-paint pattern chat/layout.tsx uses for its resume check.
            Without it the marketing page is server-rendered and painted, then
            yanked away once React hydrates and StandalonePublicGuard runs,
            which is exactly the visible flash the "/" redirect in proxy.ts was
            added to kill. The server cannot do this one: display-mode is a
            client fact, and the PWA shares its cookie jar with the ordinary
            browser, so any server-side marker would hide these pages from the
            normal browser too. Kept in sync with
            lib/standalonePublicRoutes.ts by hand — it is a handful of literal
            paths, and the guard below is the backstop if they ever drift. */}
        <script
          dangerouslySetInnerHTML={{ __html: PRE_PAINT_STANDALONE_GUARD }}
        />
        <MetaPixel />
        {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID && (
          <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />
        )}
        <Providers>
          {/* Outermost of the in-app providers: the theme applies to the
              dashboard, /chat, the marketing pages and the public store/pay
              pages alike — there is no per-surface theme, and anything that
              renders can ask for the current one. */}
          <ThemeProvider>
            <ServiceWorkerRegistrar />
            <StandalonePublicGuard />
            <ReferralCapture />
            <BlockedAccountModal />
            <CartDrawerHost />
            {/* Hydrates buyer/vendor stores so the global mobile tab bar can
                decide what to show on pages that don't mount their own sync. */}
            <IdentitySessionSync />
            <CreditsModalProvider>
              {/* BottomNav lives beside the page, not inside a shell, so the
                  prefetch providers have to wrap it too. A shell still mounts
                  its own instance for the links inside it; this one is what
                  the bar's clicks run through. */}
              <HubNavigationProgressProvider>
                <ChatNavigationProgressProvider>
                  {children}
                  {/* Signed-in tab bar — every app page except marketing/auth/legal. */}
                  <BottomNav />
                </ChatNavigationProgressProvider>
              </HubNavigationProgressProvider>
            </CreditsModalProvider>
            <Toaster
              position="top-right"
              richColors
              // Sonner's default mobile offset is a flat 16px from every edge —
              // it doesn't know about the iOS notch/status bar or Android's
              // cutouts. With viewportFit:"cover" this app draws under those
              // areas, so the toast needs the same env(safe-area-inset-*)
              // padding already used for the header/bottom bars elsewhere,
              // or it renders clipped/overlapping the status bar on mobile.
              mobileOffset={{
                top: "calc(env(safe-area-inset-top) + 16px)",
                right: "calc(env(safe-area-inset-right) + 16px)",
              }}
              toastOptions={{
                classNames: {
                  error: "bg-red-600 text-white border-red-600",
                  success: "bg-green-600 text-white border-green-600",
                  warning: "bg-yellow-500 text-black border-yellow-500",
                  info: "bg-blue-600 text-white border-blue-600",
                },
              }}
            />
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  );
}
