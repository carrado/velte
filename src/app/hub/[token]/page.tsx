import { redirect } from "next/navigation";

// Catch-all for malformed /hub/[token] URLs (usually image tokens being used as navigation)
export default function HubTokenCatchAll({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  // If someone lands here, it's likely an image URL token being used as a route
  // Redirect to the main hub page
  redirect("/hub");
}
