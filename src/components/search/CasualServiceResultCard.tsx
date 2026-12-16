"use client";

import {
  CASUAL_SERVICE_CATEGORY_LABELS,
  type CasualServiceMatch,
} from "@/types/casualService";
import { buildWhatsappLink } from "@/lib/whatsapp";

export function CasualServiceResultCard({
  match,
}: {
  match: CasualServiceMatch;
}) {
  const whatsapp =
    match.contactPreference === "whatsapp"
      ? buildWhatsappLink(
          match.phone,
          `Hi ${match.providerName}, I found your “${match.title}” listing on Velte.`,
        )
      : null;
  const phoneHref =
    match.contactPreference === "phone" && match.phone
      ? `tel:${match.phone}`
      : null;
  const emailHref =
    match.contactPreference === "email" && match.email
      ? `mailto:${match.email}`
      : null;
  const href = whatsapp ?? phoneHref ?? emailHref;

  return (
    <article className="flex h-full w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-4 text-left dark:border-white/10 dark:bg-white/5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-600">
        {match.badge} · {CASUAL_SERVICE_CATEGORY_LABELS[match.category]}
      </p>
      <h3 className="mt-1 text-sm font-semibold text-ink">{match.title}</h3>
      <p className="mt-1 line-clamp-4 text-xs leading-relaxed text-gray-500">
        {match.description}
      </p>
      <p className="mt-2 text-xs text-gray-400">
        {[match.priceRange, match.location, match.providerName]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {href ? (
        <a
          href={href}
          target={whatsapp ? "_blank" : undefined}
          rel={whatsapp ? "noreferrer" : undefined}
          className="mt-auto pt-3 text-xs font-semibold text-orange-600"
        >
          {match.contactPreference === "email"
            ? "Email them"
            : match.contactPreference === "phone"
              ? "Call them"
              : "Message on WhatsApp"}
        </a>
      ) : (
        <p className="mt-auto pt-3 text-xs text-gray-400">
          Contact preference: {match.contactPreference}
        </p>
      )}
    </article>
  );
}
