import { legacyRedirect } from "@/lib/server/legacyRedirect";

// Moved out of the /chat shell (2026-12-03) - kept so old links still land.
export default async function Page(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return legacyRedirect("/shopping-plan", props.searchParams);
}
