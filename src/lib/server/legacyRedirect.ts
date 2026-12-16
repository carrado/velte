import { redirect } from "next/navigation";

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * The buyer pages that used to live under /chat (2026-12-03) now have
 * top-level URLs. The old addresses are still in the wild — push
 * notifications, emails, bookmarks, an installed PWA — so each one redirects,
 * carrying its query string across.
 */
export async function legacyRedirect(
  to: string,
  searchParams?: Promise<SearchParams>,
): Promise<never> {
  const params = new URLSearchParams();
  const resolved = searchParams ? await searchParams : {};
  for (const [key, value] of Object.entries(resolved)) {
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else if (value !== undefined) params.set(key, value);
  }
  const qs = params.toString();
  redirect(qs ? `${to}?${qs}` : to);
}
