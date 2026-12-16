import type { GigProofAsks } from "@/types/opportunity";

// How many photos a proof must include when the vendor asks for photos.
// Mirrors velte-backend's gigs.controller.js.
export const DEFAULT_PROOF_PHOTOS = 1;
export const MAX_PROOF_PHOTOS = 10;

/** What the buyer has to send. A note is always part of it. Gigs posted
 *  before this choice existed have no record: a note, and a link if they have one. */
export function proofRequirementSentence(asks?: GigProofAsks | null): string {
  if (!asks) return "A completion note. A link is optional.";
  const parts = ["a completion note"];
  if (asks.photos?.enabled) {
    const count = asks.photos.maxImages || DEFAULT_PROOF_PHOTOS;
    parts.push(count === 1 ? "1 photo" : `${count} photos`);
  }
  if (asks.link?.enabled) parts.push("a link");
  const head = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  if (parts.length === 1) return `${head}.`;
  if (parts.length === 2) return `${head} and ${parts[1]}.`;
  return `${head}, ${parts.slice(1, -1).join(", ")}, and ${parts[parts.length - 1]}.`;
}
