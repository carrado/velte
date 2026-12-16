/** Where a person is sent when Velte can't tell who they are right now. */
export const SERVICE_UNAVAILABLE_PATH = "/service-unavailable";

/**
 * The session check answered 503: the backend (or its database) is down, so
 * Velte can't say whether the visitor is signed in. Carrying on would render
 * every page as if they were a guest, which is wrong in both directions — a
 * signed-in person looks signed out, and screens that need a session fail one
 * by one. Send them to one honest error page instead.
 *
 * A full navigation (not router.push) on purpose: it drops whatever half-loaded
 * client state the failed request left behind, and works from outside React
 * (sessionSync, api-client). No-op on the error page itself so it can't loop.
 */
export function goToServiceUnavailable(): void {
  if (typeof window === "undefined") return;
  const { pathname, search } = window.location;
  if (pathname.startsWith(SERVICE_UNAVAILABLE_PATH)) return;
  const from = encodeURIComponent(pathname + search);
  window.location.replace(`${SERVICE_UNAVAILABLE_PATH}?from=${from}`);
}

/** `from` comes from the URL, so only a same-site path is ever followed. */
export function safeReturnPath(from: string | null): string | null {
  if (!from || !from.startsWith("/") || from.startsWith("//")) return null;
  if (from.startsWith(SERVICE_UNAVAILABLE_PATH)) return null;
  return from;
}
