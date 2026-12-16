/**
 * Routes where the signed-in mobile bottom nav must stay hidden —
 * marketing, auth, and legal. App surfaces (/hub, /chat, /store, /{slug},
 * dashboard) keep it.
 */
const HIDDEN_EXACT = new Set(["/", "/welcome", "/launch"]);

const HIDDEN_PREFIXES = [
  "/about",
  "/auth",
  "/blog",
  "/careers",
  "/contact",
  "/faq",
  "/how-it-works",
  "/join",
  "/logistics/join",
  "/pricing",
  "/privacy",
  "/terms",
] as const;

export function hideMobileBottomNav(pathname: string): boolean {
  if (HIDDEN_EXACT.has(pathname)) return true;
  return HIDDEN_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
