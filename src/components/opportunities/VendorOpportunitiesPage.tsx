"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRightIcon,
  BriefcaseIcon,
  BriefcaseIllustration,
  GigTaskIllustration,
  MailIcon,
  MapPinBrokenIllustration,
  ZapIcon,
} from "@/components/icons";
import { useNavigation } from "@/components/hub/HubNavigationProgressContext";
import { VendorPostGigModal } from "@/components/hub/VendorPostGigModal";
import { VendorPostJobModal } from "@/components/opportunities/VendorPostJobModal";
import { useRealtimePollInterval } from "@/hooks/useRealtime";
import { queryKeys } from "@/lib/query-keys";
import { cn, formatNaira } from "@/lib/utils";
import {
  closeJob,
  fetchMyJobs,
  fetchPostedGigs,
} from "@/services/opportunities";
import { useUserStore } from "@/store/userStore";
import type { JobPosting } from "@/types/opportunity";

const GIG_CATEGORY: Record<string, string> = {
  audit_kyc: "KYC and storefront audit",
  delivery_logistics: "Delivery and logistics",
  photography_media: "Photography and media",
  marketing_promotion: "Marketing and promotion",
  technical_service: "Technical and installation",
  inventory_warehouse: "Inventory and warehouse",
  custom: "Custom task",
};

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
    return `${formatNaira(job.salaryMinKobo)} – ${formatNaira(job.salaryMaxKobo)}/${period}`;
  }
  if (job.salaryMinKobo) return `${formatNaira(job.salaryMinKobo)}/${period}`;
  return "Pay negotiable";
}

function jobSubtitle(job: JobPosting): string {
  const type = EMPLOYMENT[job.employmentType] || job.employmentType;
  if (job.workMode === "remote") {
    return `${type} · Remote`;
  }
  const mode = WORK_MODE[job.workMode] || "On-site";
  const loc = job.location?.trim() || "Nigeria";
  return `${type} · ${loc} (${mode})`;
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "submitted":
      return (
        <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E] border border-[#FDE68A] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40 whitespace-nowrap">
          Proof in
        </span>
      );
    case "assigned":
      return (
        <span className="inline-flex items-center rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-xs font-semibold text-[#075985] border border-[#BAE6FD] dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40 whitespace-nowrap">
          Assigned
        </span>
      );
    case "completed":
      return (
        <span className="inline-flex items-center rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#166534] border border-[#BBF7D0] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40 whitespace-nowrap">
          Completed
        </span>
      );
    case "cancelled":
    case "closed":
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700 border border-gray-200 dark:bg-white/15 dark:text-gray-800 dark:border-white/25 whitespace-nowrap">
          {status === "closed" ? "Closed" : "Cancelled"}
        </span>
      );
    case "unfunded":
      return (
        <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E] border border-[#FDE68A] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40 whitespace-nowrap">
          Awaiting payment
        </span>
      );
    case "open":
    default:
      return (
        <span className="inline-flex items-center rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#166534] border border-[#BBF7D0] dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40 whitespace-nowrap">
          Open
        </span>
      );
  }
}

export function VendorOpportunitiesPage() {
  const { navigate } = useNavigation();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const email = useUserStore((state) => state.user?.email) || "";

  const [tab, setTab] = useState<"gigs" | "jobs">(
    searchParams.get("tab") === "jobs" ? "jobs" : "gigs",
  );
  const [gigModalOpen, setGigModalOpen] = useState(false);
  const [jobModalOpen, setJobModalOpen] = useState(false);

  const pollMs = useRealtimePollInterval();
  const gigsQuery = useQuery({
    queryKey: queryKeys.opportunities.gigs,
    queryFn: fetchPostedGigs,
    refetchInterval: pollMs,
    refetchOnWindowFocus: true,
  });

  const jobsQuery = useQuery({
    queryKey: queryKeys.opportunities.jobs,
    queryFn: fetchMyJobs,
  });

  const gigs = gigsQuery.data ?? [];
  const jobs = jobsQuery.data ?? [];

  const closeMutation = useMutation({
    mutationFn: (jobId: string) => closeJob(jobId),
    onSuccess: () => {
      toast.success("Job closed successfully.");
      queryClient.invalidateQueries({ queryKey: queryKeys.opportunities.jobs });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to close job.");
    },
  });

  const refreshGigs = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.opportunities.gigs });
  const refreshJobs = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.opportunities.jobs });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") || params.get("trxref");
    if (!reference?.startsWith("gigfund_")) return;

    const url = new URL(window.location.href);
    url.searchParams.delete("gig");
    url.searchParams.delete("reference");
    url.searchParams.delete("trxref");
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/hub/gigs/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reference }),
        });
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) {
          throw new Error(json?.error || "Couldn't confirm the payment.");
        }
        toast.success("Payment received. Your gig is now open.");
        queryClient.invalidateQueries({
          queryKey: queryKeys.opportunities.gigs,
        });
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Couldn't confirm the payment.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [queryClient]);

  const continuePayment = async (id: string) => {
    try {
      const res = await fetch(`/api/hub/gigs/${id}/pay`, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok)
        throw new Error(json?.error || "Couldn't start the payment.");
      if (json?.data?.authorizationUrl) {
        window.location.href = json.data.authorizationUrl;
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't start the payment.",
      );
    }
  };

  const cancelGig = async (id: string, refund: boolean) => {
    const prompt = refund
      ? "Cancel this gig and refund the bounty?"
      : "Cancel this gig? It was never paid, so nothing is refunded.";
    if (!window.confirm(prompt)) return;
    try {
      const res = await fetch(`/api/hub/gigs/${id}/cancel`, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't cancel this gig.");
      toast.success(
        json?.data?.refunded
          ? "Gig cancelled. The bounty is being refunded."
          : "Gig cancelled.",
      );
      refreshGigs();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't cancel this gig.",
      );
    }
  };

  const handleViewGig = (id: string) => {
    navigate(`/gigs-jobs/gigs/${id}`);
  };

  const handleViewJob = (id: string) => {
    navigate(`/gigs-jobs/jobs/${id}`);
  };

  const isLoading = tab === "gigs" ? gigsQuery.isLoading : jobsQuery.isLoading;
  const isError = tab === "gigs" ? gigsQuery.isError : jobsQuery.isError;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-1 sm:px-0">
      {/* ── TOP HERO HEADER ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink leading-tight">
            Gigs &amp; Jobs
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-ink/60 max-w-xl leading-relaxed">
            Post a paid gig and review who applied, or post a job for someone to
            join the business.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            tab === "gigs" ? setGigModalOpen(true) : setJobModalOpen(true)
          }
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-all active:scale-95 cursor-pointer shrink-0 self-start"
        >
          {tab === "gigs" ? (
            <>
              <ZapIcon size={16} />
              <span>Post a gig</span>
            </>
          ) : (
            <>
              <BriefcaseIcon size={16} />
              <span>Post a job</span>
            </>
          )}
        </button>
      </div>

      {/* ── TABS NAVIGATION ROW ── */}
      <div className="flex items-center gap-3 pt-1">
        <div className="inline-flex items-center rounded-full bg-gray-100 dark:bg-white/5 p-1 border border-gray-200/60 dark:border-white/5">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "gigs"}
            onClick={() => setTab("gigs")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2",
              tab === "gigs"
                ? "bg-white dark:bg-surface text-ink shadow-xs"
                : "text-gray-500 dark:text-ink/60 hover:text-ink",
            )}
          >
            <span>Gigs</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.2 text-xs font-bold",
                tab === "gigs"
                  ? "bg-orange-50 dark:bg-orange-950/40 text-[#FF6B00]"
                  : "bg-gray-200/60 dark:bg-white/10 text-gray-500 dark:text-ink/60",
              )}
            >
              {gigs.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "jobs"}
            onClick={() => setTab("jobs")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2",
              tab === "jobs"
                ? "bg-white dark:bg-surface text-ink shadow-xs"
                : "text-gray-500 dark:text-ink/60 hover:text-ink",
            )}
          >
            <span>Jobs</span>
            <span
              className={cn(
                "rounded-full px-2 py-0.2 text-xs font-bold",
                tab === "jobs"
                  ? "bg-orange-50 dark:bg-orange-950/40 text-[#FF6B00]"
                  : "bg-gray-200/60 dark:bg-white/10 text-gray-500 dark:text-ink/60",
              )}
            >
              {jobs.length}
            </span>
          </button>
        </div>
      </div>

      {/* ── CONTENT AREA ── */}
      {isLoading ? (
        <div
          className={
            tab === "jobs"
              ? "grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
              : "space-y-3"
          }
        >
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-5 animate-pulse flex items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="h-4 w-1/2 bg-gray-200 dark:bg-white/10 rounded-md" />
                <div className="h-3 w-1/3 bg-gray-100 dark:bg-white/5 rounded-md" />
              </div>
              <div className="h-6 w-20 bg-gray-200 dark:bg-white/10 rounded-full" />
            </div>
          ))}
        </div>
      ) : isError ? (
        /* ── ERROR STATE WITH BRAND ILLUSTRATION ── */
        <div className="rounded-2xl border border-dashed border-rose-200 dark:border-rose-900/40 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
          <MapPinBrokenIllustration size={72} className="mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-ink">
              Couldn&apos;t load opportunities
            </h3>
            <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
              We couldn&apos;t connect to the server to fetch your{" "}
              {tab === "gigs" ? "gigs" : "jobs"}. Check your connection and try
              again.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (tab === "gigs") refreshGigs();
              else refreshJobs();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-ink text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-gray-100 px-4 py-2 text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            <span>Try again</span>
          </button>
        </div>
      ) : tab === "gigs" ? (
        gigs.length === 0 ? (
          /* ── GIGS EMPTY STATE WITH BRAND ILLUSTRATION ── */
          <div className="rounded-2xl border border-dashed border-gray-200/80 dark:border-white/10 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
            <GigTaskIllustration size={72} className="mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-ink">
                No gigs posted yet
              </h3>
              <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
                Pay a buyer or gig agent to complete real tasks for your store:
                storefront checks, product photo shoots, urgent deliveries, or
                hardware installations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGigModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <ZapIcon size={16} />
              <span>Post a gig</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {gigs.map((gig) => {
              const count = gig.applicantCount || gig.applications?.length || 0;
              return (
                <div
                  key={gig.id}
                  role="link"
                  tabIndex={0}
                  onClick={() => handleViewGig(gig.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      handleViewGig(gig.id);
                    }
                  }}
                  className="rounded-[12px] border border-gray-200/80 dark:border-white/10 bg-surface p-4 sm:p-5 shadow-xs transition-all hover:border-gray-300 dark:hover:border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2 sm:block">
                      <h2 className="text-sm sm:text-base font-bold text-ink leading-snug tracking-tight">
                        {gig.title}
                      </h2>
                      <div className="sm:hidden shrink-0">
                        <StatusBadge status={gig.status} />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-ink/60 flex-wrap">
                      <span>{GIG_CATEGORY[gig.category] || "Custom task"}</span>
                      <span>·</span>
                      <span>
                        {gig.location} ({WORK_MODE[gig.workMode] || "On-site"})
                      </span>
                      <span>·</span>
                      <span className="font-medium text-gray-600 dark:text-ink/80">
                        {count === 1 ? "1 applied" : `${count} applied`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-white/5">
                    <div className="text-sm sm:text-base font-extrabold text-ink tracking-tight">
                      {formatNaira(gig.rewardKobo)}
                    </div>
                    <div className="hidden sm:block">
                      <StatusBadge status={gig.status} />
                    </div>
                    {gig.status === "unfunded" && (
                      <>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            continuePayment(gig.id);
                          }}
                          className="inline-flex items-center rounded-[12px] bg-[#FF6B00] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          Complete payment
                        </button>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            cancelGig(gig.id, false);
                          }}
                          className="inline-flex items-center rounded-[12px] border border-gray-200 px-3.5 py-1.5 text-xs font-bold text-ink cursor-pointer dark:border-white/10"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleViewGig(gig.id);
                      }}
                      className="inline-flex items-center rounded-[12px] bg-[#FF6B00] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-orange-600 transition-all cursor-pointer"
                    >
                      View
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : jobs.length === 0 ? (
        /* ── JOBS EMPTY STATE WITH BRAND ILLUSTRATION ── */
        <div className="rounded-2xl border border-dashed border-gray-200/80 dark:border-white/10 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
          <BriefcaseIllustration size={72} className="mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-ink">No jobs posted yet</h3>
            <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
              Post open employment roles when you are hiring someone into your
              business. Applicants will send their CV directly to your
              designated email.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setJobModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <BriefcaseIcon size={16} />
            <span>Post a job</span>
          </button>
        </div>
      ) : (
        /* ── JOBS LIST GRID ── */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="rounded-2xl sm:rounded-3xl border border-gray-200/80 dark:border-white/10 bg-surface p-5 sm:p-6 shadow-xs transition-all hover:border-gray-300 dark:hover:border-white/20 flex flex-col justify-between"
            >
              {/* Top Section */}
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base sm:text-lg font-bold text-ink leading-tight tracking-tight">
                    {job.title}
                  </h2>
                  <div className="shrink-0">
                    <StatusBadge status={job.status} />
                  </div>
                </div>

                <div className="text-xs text-gray-500 dark:text-ink/60 mt-1">
                  {jobSubtitle(job)}
                </div>

                <div className="pt-2.5 text-xs sm:text-sm font-bold text-ink tracking-tight font-mono sm:font-sans">
                  {payLabel(job)}
                </div>

                <p className="pt-2 text-xs text-gray-600 dark:text-ink/70 leading-relaxed whitespace-pre-wrap">
                  {job.description}
                </p>
              </div>

              {/* Bottom Divider & Footer Actions */}
              <div className="mt-5 pt-3.5 border-t border-gray-100 dark:border-white/5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-ink/60 min-w-0 max-w-[200px] sm:max-w-none truncate">
                  {job.applicationEmail ? (
                    <>
                      <MailIcon size={14} className="shrink-0 text-gray-400" />
                      <span className="truncate">{job.applicationEmail}</span>
                    </>
                  ) : (
                    <span className="truncate">
                      No longer accepting applications
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-auto sm:ml-0">
                  {job.status === "open" && (
                    <button
                      type="button"
                      disabled={
                        closeMutation.isPending &&
                        closeMutation.variables === job.id
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        closeMutation.mutate(job.id);
                      }}
                      className="h-8 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent hover:bg-gray-100 dark:hover:bg-white/5 px-3 text-xs font-semibold text-gray-700 dark:text-ink transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {closeMutation.isPending &&
                      closeMutation.variables === job.id
                        ? "Closing…"
                        : "Close job"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleViewJob(job.id)}
                    className="h-8 inline-flex items-center gap-1 rounded-xl border border-gray-200/90 dark:border-white/10 bg-white dark:bg-white/5 hover:border-orange-500/50 hover:text-[#FF6B00] px-3 text-xs font-bold text-ink transition-all cursor-pointer shadow-2xs"
                  >
                    <span>View</span>
                    <ArrowRightIcon size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── MODALS ── */}
      <VendorPostGigModal
        open={gigModalOpen}
        onClose={() => setGigModalOpen(false)}
        onSuccess={() => {
          setTab("gigs");
          refreshGigs();
        }}
      />
      <VendorPostJobModal
        open={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        onPosted={() => {
          setTab("jobs");
          refreshJobs();
        }}
      />
    </div>
  );
}
