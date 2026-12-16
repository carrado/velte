import { legacyRedirect } from "@/lib/server/legacyRedirect";

// Moved out of the /chat shell (2026-12-03) - kept so old links (notably the
// shopping-plan digest notification) still land.
export default async function Page(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await props.params;
  return legacyRedirect(
    `/shopping-plan/${encodeURIComponent(id)}`,
    props.searchParams,
  );
}
