import { getOptionalUserAuth } from "@/lib/server/guards";

export type ViewerKind = "vendor" | "buyer" | "guest";

/**
 * Who is looking, decided from the unified session (`auth_token`): its
 * `activeRole` is "buyer" for buyers and "vendor" (default) otherwise.
 */
export async function getViewerKind(): Promise<ViewerKind> {
  const session = await getOptionalUserAuth();
  if (session) {
    return session.activeRole === "buyer" ? "buyer" : "vendor";
  }
  return "guest";
}
