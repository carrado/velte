"use client";

import Link from "next/link";

import { ChevronRightIcon, ClockIcon } from "@/components/icons";
import {
  isUrgent,
  itemsSummary,
  JobStatusBadge,
  RouteLine,
  timeLeft,
  useNow,
  formatWhen,
} from "@/components/logistics/portal/jobUi";
import { cn, formatNaira } from "@/lib/utils";
import type { LogisticsJob } from "@/types/logistics";

/** What the card says about where the job is in its life. */
function Footnote({ job, now }: { job: LogisticsJob; now: number }) {
  if (job.status === "offered") {
    const left = timeLeft(job.offerExpiresAt, now);
    const urgent = isUrgent(job.offerExpiresAt, now);
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-[11px] font-bold",
          urgent
            ? "text-red-600 dark:text-red-300"
            : "text-amber-700 dark:text-amber-300",
        )}
      >
        <ClockIcon size={13} />
        {left ? `Respond within ${left}` : "Offer expiring"}
      </span>
    );
  }
  if (job.status === "accepted") {
    return (
      <span className="text-[11px] font-semibold text-gray-500 dark:text-ink/60">
        {job.stage.awaitingVendor
          ? "Waiting for the vendor to confirm"
          : job.stage.readyForPickup
            ? "Ready for pickup"
            : "Accepted"}
      </span>
    );
  }
  const when =
    job.completedAt ?? job.deliveredAt ?? job.declinedAt ?? job.createdAt;
  return (
    <span className="text-[11px] font-semibold text-gray-500 dark:text-ink/60">
      {formatWhen(when)}
    </span>
  );
}

export function JobCard({
  job,
  onAccept,
  accepting,
  highlight,
}: {
  job: LogisticsJob;
  /** Offers get a one-tap accept; omit to hide it. */
  onAccept?: (id: string) => void;
  accepting?: boolean;
  highlight?: boolean;
}) {
  const now = useNow();
  const offer = job.status === "offered";
  const urgent = offer && isUrgent(job.offerExpiresAt, now);

  return (
    <article
      className={cn(
        "group rounded-3xl border bg-surface p-4 shadow-xs transition-shadow hover:shadow-md sm:p-5",
        offer || highlight
          ? "border-orange-200 dark:border-orange-500/30"
          : "border-gray-200 dark:border-white/10",
        urgent && "ring-2 ring-red-500/15",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-black tracking-wide text-ink">
              {job.ref}
            </span>
            <JobStatusBadge status={job.status} />
          </div>
          <p className="mt-1 truncate text-xs text-gray-500 dark:text-ink/60">
            {itemsSummary(job.items)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-black leading-none tracking-tight text-ink sm:text-xl">
            {formatNaira(job.feeKobo)}
          </p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-ink/50">
            Your fee
          </p>
        </div>
      </div>

      <RouteLine
        className="mt-4"
        from={job.route.fromState}
        to={job.route.toState}
        distanceKm={job.route.distanceKm}
        estimated={job.route.estimated}
      />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 dark:border-white/10 pt-3.5">
        <Footnote job={job} now={now} />
        <div className="flex items-center gap-2">
          {offer && onAccept && (
            <button
              type="button"
              disabled={accepting}
              onClick={() => onAccept(job.id)}
              className="rounded-xl bg-[#ff5500] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#e64d00] disabled:opacity-60 cursor-pointer"
            >
              {accepting ? "Accepting…" : "Accept"}
            </button>
          )}
          <Link
            href={`/logistics/jobs/${job.id}`}
            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 dark:border-white/10 px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:bg-gray-50 dark:hover:bg-white/5"
          >
            {offer ? "Review" : "Open"}
            <ChevronRightIcon size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
}
