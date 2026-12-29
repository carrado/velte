"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Briefcase,
  CalendarBlank,
  Clock,
  Envelope,
  MapPin,
} from "@/components/icons/material";
import {
  JobClosedIllustration,
  MapPinBrokenIllustration,
} from "@/components/icons";
import { queryKeys } from "@/lib/query-keys";
import { cn, formatNaira, timeAgo } from "@/lib/utils";
import { closeJob, fetchJob } from "@/services/opportunities";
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
  const period = job.salaryPeriod === "year" ? "year" : "month";
  if (job.salaryMinKobo && job.salaryMaxKobo) {
    return `${formatNaira(job.salaryMinKobo)} – ${formatNaira(job.salaryMaxKobo)} / ${period}`;
  }
  if (job.salaryMinKobo) return `${formatNaira(job.salaryMinKobo)} / ${period}`;
  return "Pay negotiable";
}

function formatDeadline(deadline?: string | null): string | null {
  if (!deadline) return null;
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: string }) {
  const closed = status === "closed";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border whitespace-nowrap",
        closed
          ? "bg-gray-100 text-gray-700 border-gray-200 dark:bg-white/15 dark:text-gray-800 dark:border-white/25"
          : "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40",
      )}
    >
      {closed ? "Closed" : "Open"}
    </span>
  );
}

export function VendorJobDetailPage({ id }: { id: string }) {
  const queryClient = useQueryClient();

  const jobQuery = useQuery({
    queryKey: queryKeys.opportunities.jobDetail(id),
    queryFn: () => fetchJob(id),
  });

  const closeMutation = useMutation({
    mutationFn: () => closeJob(id),
    onSuccess: async () => {
      toast.success("Job closed successfully.");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.opportunities.jobs,
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.opportunities.jobDetail(id),
        }),
      ]);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to close job.");
    },
  });

  if (jobQuery.isLoading) {
    return (
      <div className="w-full space-y-4">
        <div className="h-28 w-full rounded-2xl bg-gray-200 dark:bg-white/10 animate-pulse" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-20 rounded-2xl bg-gray-100 dark:bg-white/5 animate-pulse"
            />
          ))}
        </div>
        <div className="h-40 w-full rounded-2xl bg-gray-100 dark:bg-white/5 animate-pulse" />
      </div>
    );
  }

  if (jobQuery.isError) {
    return (
      <div className="w-full rounded-2xl border border-dashed border-rose-200 dark:border-rose-900/40 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
        <MapPinBrokenIllustration size={72} className="mx-auto" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-ink">
            Couldn&apos;t load this job
          </h3>
          <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
            Check your connection and try again.
          </p>
        </div>
        <button
          type="button"
          onClick={() => jobQuery.refetch()}
          className="inline-flex items-center rounded-xl bg-ink text-white px-4 py-2 text-xs font-bold hover:bg-black transition cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  const job = jobQuery.data;
  if (!job) {
    return (
      <div className="w-full rounded-2xl border border-gray-200/80 bg-surface px-6 py-16 text-center dark:border-white/10">
        <p className="text-sm text-gray-500">Job not found.</p>
      </div>
    );
  }

  const type = EMPLOYMENT[job.employmentType] || job.employmentType;
  const mode = WORK_MODE[job.workMode] || "On-site";
  const place =
    job.workMode === "remote" ? "Remote" : job.location?.trim() || "Nigeria";
  const deadline = formatDeadline(job.deadline);
  const posted = job.createdAt ? timeAgo(job.createdAt) : null;

  const facts = [
    { label: "Role", value: type, icon: Briefcase },
    { label: "Where", value: `${place} · ${mode}`, icon: MapPin },
    { label: "Posted", value: posted || "Just now", icon: Clock },
    {
      label: "Applications close",
      value: deadline || "No deadline",
      icon: CalendarBlank,
    },
  ];

  return (
    <div className="w-full space-y-5">
      <section className="rounded-2xl border border-gray-200/80 bg-surface p-6 sm:p-8 dark:border-white/10 shadow-xs">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center rounded-full bg-orange-50 px-3 py-0.5 text-xs font-semibold text-orange-700 border border-orange-200/60 dark:bg-orange-950/40 dark:text-orange-400 dark:border-orange-800/40">
                {type}
              </span>
              <StatusBadge status={job.status} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink leading-tight">
              {job.title}
            </h1>
            <p className="max-w-3xl text-sm text-gray-500 dark:text-ink/60">
              Applicants email a CV to the address on this job.
            </p>
          </div>

          <div className="w-full rounded-2xl border border-gray-200/80 bg-gray-50/70 p-5 dark:border-white/10 dark:bg-white/[0.03] lg:w-72 lg:shrink-0">
            <p className="text-[11px] font-bold tracking-wider text-gray-400 uppercase dark:text-ink/40">
              Pay
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
              {payLabel(job)}
            </p>
            {job.status === "open" ? (
              <button
                type="button"
                disabled={closeMutation.isPending}
                onClick={() => closeMutation.mutate()}
                className="mt-4 inline-flex w-full items-center justify-center rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-gray-50 cursor-pointer disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              >
                {closeMutation.isPending ? "Closing…" : "Close job"}
              </button>
            ) : (
              <p className="mt-2 text-xs text-gray-500 dark:text-ink/60">
                This role is no longer accepting applications.
              </p>
            )}
          </div>
        </div>
      </section>

      {job.status === "closed" && (
        <section className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-6 py-8 text-center dark:border-white/15 dark:bg-white/[0.03] sm:flex-row sm:text-left">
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
              It is no longer open for applications and buyers can no longer
              apply.
            </p>
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {facts.map((fact) => (
          <div
            key={fact.label}
            className="rounded-2xl border border-gray-200/80 bg-surface px-4 py-4 dark:border-white/10"
          >
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-gray-400 uppercase dark:text-ink/40">
              <fact.icon size={14} />
              {fact.label}
            </div>
            <p className="mt-2 text-sm font-semibold text-ink">{fact.value}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-gray-200/80 bg-surface p-6 sm:p-8 dark:border-white/10 shadow-xs">
        <h2 className="text-[11px] font-bold tracking-wider text-gray-400 uppercase dark:text-ink/40">
          The role
        </h2>
        <p className="mt-3 text-sm sm:text-base text-gray-700 dark:text-ink/80 leading-relaxed whitespace-pre-wrap">
          {job.description}
        </p>
      </section>
    </div>
  );
}
