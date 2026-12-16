/**
 * A `?redirect=` value is only ever followed when it is an in-app absolute
 * path. `//host` is protocol-relative, so it would leave the site.
 */
export function safeRedirect(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

/** Client-only: reads `?redirect=` from the current URL at event time (not
 *  render), so a page needn't wrap itself in Suspense for useSearchParams. */
export function readRedirectParam(): string | null {
  if (typeof window === "undefined") return null;
  return safeRedirect(
    new URLSearchParams(window.location.search).get("redirect"),
  );
}
