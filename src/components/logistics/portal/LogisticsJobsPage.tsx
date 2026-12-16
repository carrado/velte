"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ClipboardListIcon,
  PackageIcon,
  TruckIcon,
} from "@/components/icons";
import { JobCard } from "@/components/logistics/portal/JobCard";
import { EmptyPanel } from "@/components/logistics/portal/jobUi";
import {
  firmKeys,
  PageHeader,
} from "@/components/logistics/portal/LogisticsShell";
import { useJobActions } from "@/components/logistics/portal/useJobActions";
import { cn } from "@/lib/utils";
import { fetchJobs } from "@/services/logisticsJobs";
import type { JobTab } from "@/types/logistics";

const TABS: { key: JobTab; label: string }[] = [
  { key: "offers", label: "Offers" },
  { key: "active", label: "Active" },
  { key: "history", label: "History" },
];

const EMPTY: Record<JobTab, { title: string; body: string }> = {
  offers: {
    title: "No new offers",
    body: "When a buyer books you at checkout, the offer lands here. You have 12 hours to accept it.",
  },
  active: {
    title: "Nothing in progress",
    body: "Jobs you accept show up here until they are delivered.",
  },
  history: {
    title: "No past jobs yet",
    body: "Completed, declined and expired jobs are kept here.",
  },
};

// The firm's job board: offers to answer, deliveries in flight, and what's done.
export function LogisticsJobsPage() {
  const [tab, setTab] = useState<JobTab>("offers");
  const [page, setPage] = useState(1);
  const { accept } = useJobActions();

  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: [...firmKeys.jobs, tab, page],
    queryFn: () => fetchJobs(tab, page),
    placeholderData: keepPreviousData,
    refetchInterval: tab === "history" ? false : 20_000,
  });

  const counts = data?.counts;
  const totalPages = data?.pagination.totalPages ?? 1;

  return (
    <>
      <PageHeader
        title="Delivery jobs"
        description="Accept the jobs you can cover, collect with the vendor's PIN, and deliver with the buyer's code. You're paid when delivery is confirmed."
      />

      <div
        role="tablist"
        className="mb-5 inline-flex w-full rounded-2xl border border-gray-200 dark:border-white/10 bg-surface p-1 shadow-xs sm:w-auto"
      >
        {TABS.map((t) => {
          const active = t.key === tab;
          const n = counts?.[t.key];
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-extrabold transition-colors cursor-pointer sm:flex-none",
                active
                  ? "bg-[#ff5500] text-white shadow-sm"
                  : "text-gray-600 hover:text-ink dark:text-ink/70",
              )}
            >
              {t.label}
              {n != null && n > 0 && (
                <span
                  className={cn(
                    "min-w-5 rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none",
                    active
                      ? "bg-white/25 text-white"
                      : t.key === "offers"
                        ? "bg-[#ff5500] text-white"
                        : "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-ink/70",
                  )}
                >
                  {n}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isPending ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-3xl border border-gray-200 dark:border-white/10 bg-surface"
            />
          ))}
        </div>
      ) : isError ? (
        <EmptyPanel icon={ClipboardListIcon} title="We couldn't load your jobs">
          Check your connection and{" "}
          <button
            type="button"
            onClick={() => void refetch()}
            className="font-bold text-[#ff5500] hover:underline cursor-pointer"
          >
            try again
          </button>
          .
        </EmptyPanel>
      ) : data.jobs.length === 0 ? (
        <EmptyPanel
          icon={tab === "active" ? TruckIcon : PackageIcon}
          title={EMPTY[tab].title}
        >
          {EMPTY[tab].body}
        </EmptyPanel>
      ) : (
        <div
          className={cn(
            "space-y-3 transition-opacity",
            isFetching && "opacity-80",
          )}
        >
          {data.jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onAccept={
                tab === "offers" ? (id) => accept.mutate(id) : undefined
              }
              accepting={accept.isPending && accept.variables === job.id}
            />
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3.5 py-2 text-xs font-bold text-ink disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeftIcon size={13} /> Previous
              </button>
              <span className="text-xs font-semibold text-gray-500 dark:text-ink/60">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3.5 py-2 text-xs font-bold text-ink disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRightIcon size={13} />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
