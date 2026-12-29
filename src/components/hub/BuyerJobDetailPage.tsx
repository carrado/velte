"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  Buildings,
  CalendarBlank,
  Envelope,
  MapPin,
} from "@/components/icons/material";
import {
  JobClosedIllustration,
  MapPinBrokenIllustration,
} from "@/components/icons";
import { optimizedImageUrl } from "@/lib/cloudinary";
import { queryKeys } from "@/lib/query-keys";
import { cn, formatNaira, timeAgo } from "@/lib/utils";
import { fetchJob } from "@/services/opportunities";
import type { JobPosting } from "@/types/opportunity";

const EMPLOYMENT: Record<string, string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  internship: "Internship",
};

const WORK_MODE: Record<string, string> = {
  remote: "Remote",
  "on-site": "On-site",
  hybrid: "Hybrid",
};

function payLabel(job: JobPosting): string {
  if (job.salaryNegotiable) return "Pay negotiable";
  const period = job.salaryPeriod === "year" ? "a year" : "a month";
  if (job.salaryMinKobo && job.salaryMaxKobo) {
    return `${formatNaira(job.salaryMinKobo)} – ${formatNaira(job.salaryMaxKobo)}`;
  }
  if (job.salaryMinKobo) return formatNaira(job.salaryMinKobo);
  return "Pay negotiable";
}

function payNote(job: JobPosting): string {
  if (job.salaryNegotiable || (!job.salaryMinKobo && !job.salaryMaxKobo)) {
    return "The business will discuss pay with you.";
  }
  return job.salaryPeriod === "year" ? "Per year" : "Per month";
}

function formatDeadline(deadline?: string | null): string | null {
  if (!deadline) return null;
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "VB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function BuyerJobDetailPage({ id }: { id: string }) {
  const jobQuery = useQuery({
    queryKey: queryKeys.opportunities.openJob(id),
    queryFn: () => fetchJob(id),
  });

  if (jobQuery.isLoading) {
    return (
      <div className="w-full">
        <div className="h-52 w-full animate-pulse bg-gray-200 dark:bg-white/10" />
        <div className="grid w-full gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-10">
          <div className="h-64 animate-pulse rounded-[12px] bg-gray-100 dark:bg-white/5" />
          <div className="h-48 animate-pulse rounded-[12px] bg-gray-100 dark:bg-white/5" />
        </div>
      </div>
    );
  }

  if (jobQuery.isError || !jobQuery.data) {
    return (
      <div className="w-full px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-lg rounded-[12px] border border-dashed border-rose-200 bg-surface p-10 text-center dark:border-rose-900/40">
          <MapPinBrokenIllustration size={72} className="mx-auto" />
          <h1 className="mt-4 text-lg font-bold text-ink">
            This job is unavailable
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-ink/60">
            It may have been closed, or the connection dropped. Try again in a
            moment.
          </p>
          <button
            type="button"
            onClick={() => jobQuery.refetch()}
            className="mt-5 inline-flex h-10 items-center rounded-[12px] bg-ink px-4 text-xs font-bold text-white cursor-pointer"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const job = jobQuery.data;
  const businessName = job.business?.name || "Verified business";
  const avatar = job.business?.avatar
    ? optimizedImageUrl(job.business.avatar)
    : "";
  const type = EMPLOYMENT[job.employmentType] || "Role";
  const mode = WORK_MODE[job.workMode] || "On-site";
  const place =
    job.workMode === "remote" ? "Remote" : job.location?.trim() || "Nigeria";
  const deadline = formatDeadline(job.deadline);
  const closed =
    job.status === "closed" ||
    (Boolean(job.deadline) &&
      new Date(job.deadline as string).getTime() < Date.now());
  const posted = job.createdAt ? timeAgo(job.createdAt) : null;
  const subject = encodeURIComponent(`Application: ${job.title}`);

  const facts = [
    { label: "Employment", value: type, icon: Briefcase },
    { label: "Location", value: place, icon: MapPin },
    { label: "Work mode", value: mode, icon: Buildings },
    {
      label: "Applications",
      value: closed ? "Closed" : deadline ? `Close ${deadline}` : "Open",
      icon: CalendarBlank,
    },
  ];

  return (
    <div className="w-full">
      <header className="w-full border-b border-gray-200/80 bg-surface dark:border-white/10">
        <div className="w-full px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 space-y-4">
              <div className="flex items-center gap-3">
                {avatar ? (
                  <img
                    src={avatar}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-[12px] object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#16120E] text-sm font-bold text-white">
                    {initials(businessName)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {businessName}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-ink/60">
                    {posted ? `Posted ${posted}` : "Open role"}
                  </p>
                </div>
                <span
                  className={cn(
                    "ml-auto inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold lg:ml-2",
                    closed
                      ? "border-gray-200 bg-gray-100 text-gray-700 dark:border-gray-400 dark:bg-white/15 dark:text-gray-800"
                      : "border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]",
                  )}
                >
                  {closed ? "Closed" : "Open"}
                </span>
              </div>
              <h1 className="max-w-4xl text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {job.title}
              </h1>
            </div>

            <div className="w-full rounded-[12px] border border-gray-200/80 p-5 dark:border-white/10 lg:w-80 lg:shrink-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-ink/40">
                Pay
              </p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
                {payLabel(job)}
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-ink/60">
                {payNote(job)}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="grid w-full gap-3 px-4 pt-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-10">
        {facts.map((fact) => (
          <div
            key={fact.label}
            className="rounded-[12px] border border-gray-200/80 bg-surface px-4 py-4 dark:border-white/10"
          >
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-ink/40">
              <fact.icon size={14} />
              {fact.label}
            </div>
            <p className="mt-2 text-sm font-semibold text-ink">{fact.value}</p>
          </div>
        ))}
      </div>

      {closed && (
        <div className="px-4 pt-6 sm:px-6 lg:px-10">
          <div className="flex flex-col items-center gap-4 rounded-[12px] border border-dashed border-gray-300 bg-gray-50 px-6 py-8 text-center dark:border-white/15 dark:bg-white/[0.03] sm:flex-row sm:text-left">
            <JobClosedIllustration size={96} className="shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-ink/40">
                Applications closed
              </p>
              <h2 className="mt-1 text-lg font-extrabold tracking-tight text-ink">
                This job has closed
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-ink/70">
                {deadline
                  ? `Applications for this role closed on ${deadline}. `
                  : ""}
                It is no longer open for applications — you can still read the
                details below.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid w-full items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-10">
        <article className="rounded-[12px] border border-gray-200/80 bg-surface p-6 sm:p-8 dark:border-white/10">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-ink/40">
            About the role
          </h2>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-700 dark:text-ink/80 sm:text-base">
            {job.description}
          </p>
        </article>

        <aside className="rounded-[12px] border border-gray-200/80 bg-surface p-6 dark:border-white/10 lg:sticky lg:top-4">
          <h2 className="text-base font-bold text-ink">
            {closed ? "Applications closed" : "Apply for this role"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500 dark:text-ink/60">
            {closed
              ? "This job has passed its closing date and no longer accepts applications."
              : `Send your CV by email. ${businessName} reads applications at this address.`}
          </p>
          {closed ? (
            <span
              aria-disabled="true"
              className="mt-5 inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-[12px] bg-gray-200 text-sm font-bold text-gray-500 dark:bg-white/10 dark:text-gray-400"
            >
              <Envelope size={16} />
              Applications closed
            </span>
          ) : (
            <>
              <a
                href={`mailto:${job.applicationEmail}?subject=${subject}`}
                className={cn(
                  "mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[12px] bg-[#FF6B00] text-sm font-bold text-white hover:bg-orange-600",
                )}
              >
                <Envelope size={16} />
                Email your CV
              </a>
              <p className="mt-3 break-all text-center text-xs text-gray-500 dark:text-ink/60">
                {job.applicationEmail}
              </p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
