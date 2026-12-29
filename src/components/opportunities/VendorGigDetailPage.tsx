"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  CaretDown,
  CheckCircle,
  Clock,
  FileText,
  Folder,
  MapPin,
  Users,
} from "@/components/icons/material";
import { MapPinBrokenIllustration } from "@/components/icons";
import { useNavigation } from "@/components/hub/HubNavigationProgressContext";
import { VendorPostGigModal } from "@/components/hub/VendorPostGigModal";
import { useRealtimePollInterval } from "@/hooks/useRealtime";
import { optimizedImageUrl } from "@/lib/cloudinary";
import { DEFAULT_PORTFOLIO_IMAGES } from "@/lib/gigPortfolio";
import { proofRequirementSentence } from "@/lib/gigProof";
import { queryKeys } from "@/lib/query-keys";
import { cn, formatNaira, timeAgo } from "@/lib/utils";
import {
  approveGigWork,
  assignGigApplicant,
  declineGigProof,
  fetchGigDetails,
} from "@/services/opportunities";
import type { PostedGig, PostedGigApplication } from "@/types/opportunity";

const GIG_CATEGORY: Record<string, string> = {
  audit_kyc: "KYC and storefront audit",
  delivery_logistics: "Delivery and logistics",
  photography_media: "Photography and media",
  marketing_promotion: "Marketing and promotion",
  technical_service: "Technical and installation",
  inventory_warehouse: "Inventory and warehouse",
  custom: "Custom task",
};

const SAMPLE_GIG_DETAILS: Record<string, PostedGig> = {
  "sample-gig-1": {
    id: "sample-gig-1",
    title: "Product Photography — 24 New Sneakers",
    description:
      "Shoot 4 angles per pair (side profile, three-quarter front, heel, and sole) on a clean light background at our Yaba showroom. Upload 96 edited high-res JPEGs and confirm true-to-life colorway accuracy before leaving.",
    category: "photography_media",
    workMode: "on-site",
    location: "Yaba, Lagos",
    rewardType: "instant",
    rewardKobo: 2500000,
    deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    status: "submitted",
    applicantCount: 3,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    applications: [
      {
        id: "sample-app-1",
        buyerId: "buyer-1",
        buyerName: "Chinedu Okafor",
        buyerAvatar: null,
        pitch:
          "Commercial product photographer with a portable lightbox and macro lens. Ready to shoot tomorrow morning at your Yaba showroom.",
        proposedDuration: "1 day",
        status: "submitted",
        submissionProof: {
          notes:
            "Uploaded 96 edited JPEGs to Velte Media Folder #408 (4 angles × 24 pairs, white-balanced and cropped to 1:1). Ready for your review.",
          links: ["Velte Media Folder #408 (96 files)"],
          submittedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        },
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "sample-app-2",
        buyerId: "buyer-2",
        buyerName: "Amina Bello",
        buyerAvatar: null,
        pitch:
          "I shoot footwear for two boutiques in Surulere and can deliver same-evening color-graded edits.",
        proposedDuration: "1 day",
        status: "rejected",
        submissionProof: null,
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "sample-app-3",
        buyerId: "buyer-3",
        buyerName: "Damilola Adeyemi",
        buyerAvatar: null,
        pitch: "Available with studio strobes, light tent, and tripod.",
        proposedDuration: "2 days",
        status: "rejected",
        submissionProof: null,
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ],
  },
};

function getTwoInitials(name?: string | null): string {
  const parts = (name || "Buyer").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "VU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDeadline(deadline?: string | null): string {
  if (!deadline) return "Open timeline";
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return "Open timeline";
  const diffDays = Math.ceil(
    (date.getTime() - Date.now()) / (1000 * 60 * 60 * 24),
  );
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays > 1 && diffDays <= 7) return `In ${diffDays} days`;
  return date.toLocaleDateString("en-NG", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "submitted":
      return (
        <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E] border border-[#FDE68A] dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40 whitespace-nowrap">
          Proof in
        </span>
      );
    case "accepted":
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
    case "rejected":
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600 border border-gray-200 dark:bg-white/10 dark:text-gray-300 dark:border-white/10 whitespace-nowrap">
          Not selected
        </span>
      );
    case "pending":
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700 border border-gray-200 dark:bg-white/10 dark:text-gray-300 dark:border-white/10 whitespace-nowrap">
          Applied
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

export function VendorGigDetailPage({ id }: { id: string }) {
  const { navigate } = useNavigation();
  const queryClient = useQueryClient();

  // Local state for sample gig demo approval
  const [sampleApproved, setSampleApproved] = useState(false);
  const [sampleAssignedAppId, setSampleAssignedAppId] = useState<string | null>(
    null,
  );
  const [cancelling, setCancelling] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showDecline, setShowDecline] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [reopenGig, setReopenGig] = useState(false);
  const [openApplicantId, setOpenApplicantId] = useState<string | null>(null);

  const pollMs = useRealtimePollInterval();
  const gigQuery = useQuery({
    queryKey: queryKeys.opportunities.gigDetail(id),
    queryFn: () => fetchGigDetails(id),
    enabled: !id.startsWith("sample-"),
    refetchInterval: pollMs,
    refetchOnWindowFocus: true,
  });

  // A proposal can land while the edit form is open. Editing locks at the
  // first one, so close the form instead of letting the save fail.
  const appliedCount = gigQuery.data
    ? Math.max(
        gigQuery.data.applicantCount || 0,
        gigQuery.data.applications?.length || 0,
      )
    : 0;
  useEffect(() => {
    // Closes quietly; the page already shows "Editing is closed".
    if (editing && appliedCount > 0) setEditing(false);
  }, [editing, appliedCount]);

  const assignMutation = useMutation({
    mutationFn: (applicationId: string) =>
      assignGigApplicant(id, applicationId),
    onSuccess: () => {
      toast.success("Gig assigned! The agent has been notified.");
      queryClient.invalidateQueries({
        queryKey: queryKeys.opportunities.gigDetail(id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.opportunities.gigs });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to assign gig.");
    },
  });

  const declineMutation = useMutation({
    mutationFn: (input: { reason: string; reopen: boolean }) =>
      declineGigProof(id, input.reason, input.reopen),
    onSuccess: (message) => {
      toast.success(message);
      setShowDecline(false);
      setDeclineReason("");
      setReopenGig(false);
      queryClient.invalidateQueries({
        queryKey: queryKeys.opportunities.gigDetail(id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.opportunities.gigs });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Couldn't cancel this proof.");
    },
  });

  const approveMutation = useMutation({
    mutationFn: () => approveGigWork(id),
    onSuccess: (message) => {
      toast.success(message);
      queryClient.invalidateQueries({
        queryKey: queryKeys.opportunities.gigDetail(id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.opportunities.gigs });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to approve work.");
    },
  });

  // Resolve data: real backend data first, or fallback to sample data if id is sample
  const gig: PostedGig | null = useMemo(() => {
    if (gigQuery.data) return gigQuery.data;
    if (id.startsWith("sample-")) {
      const base = SAMPLE_GIG_DETAILS[id] || SAMPLE_GIG_DETAILS["sample-gig-1"];
      if (!base) return null;
      if (sampleApproved) {
        return {
          ...base,
          status: "completed",
          applications: base.applications.map((a) =>
            a.status === "submitted"
              ? { ...a, status: "completed" as const }
              : a,
          ),
        };
      }
      if (sampleAssignedAppId) {
        return {
          ...base,
          status: "assigned",
          applications: base.applications.map((a) =>
            a.id === sampleAssignedAppId
              ? { ...a, status: "accepted" as const }
              : { ...a, status: "rejected" as const },
          ),
        };
      }
      return base;
    }
    return null;
  }, [gigQuery.data, id, sampleApproved, sampleAssignedAppId]);

  // The first proposal is open when the page loads. A later choice — including
  // closing it — is left alone, and a different gig starts open again.
  const defaultApplicantId = gig?.applications?.[0]?.id ?? null;
  const applicantDefaultFor = useRef<string | null>(null);
  useEffect(() => {
    if (!defaultApplicantId) return;
    if (applicantDefaultFor.current === id) return;
    applicantDefaultFor.current = id;
    setOpenApplicantId(defaultApplicantId);
  }, [id, defaultApplicantId]);

  const handleApprove = () => {
    if (id.startsWith("sample-")) {
      setSampleApproved(true);
      toast.success("Work approved.");
      return;
    }
    approveMutation.mutate();
  };

  const handleCancelAndRefund = async () => {
    if (
      !window.confirm(
        "Cancel this gig and refund the bounty? This is only available before someone is assigned.",
      )
    ) {
      return;
    }
    if (id.startsWith("sample-")) {
      toast.success("Gig cancelled. The bounty is being refunded.");
      navigate("/gigs-jobs");
      return;
    }
    setCancelling(true);
    try {
      const res = await fetch(`/api/hub/gigs/${id}/cancel`, { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || "Couldn't cancel this gig.");
      }
      toast.success(
        json?.data?.refunded
          ? "Gig cancelled. The bounty is being refunded."
          : "Gig cancelled.",
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.opportunities.gigs });
      navigate("/gigs-jobs");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't cancel this gig.",
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleAssign = (appId: string) => {
    if (id.startsWith("sample-")) {
      setSampleAssignedAppId(appId);
      toast.success("Gig assigned! The agent has been notified.");
      return;
    }
    assignMutation.mutate(appId);
  };

  if (!id.startsWith("sample-") && gigQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6 px-1 py-4 sm:px-0 animate-pulse">
        <div className="h-5 w-32 bg-gray-200 dark:bg-white/10 rounded-md" />
        <div className="h-64 rounded-2xl bg-surface border border-gray-200/80 dark:border-white/10 p-6" />
        <div className="h-40 rounded-2xl bg-surface border border-gray-200/80 dark:border-white/10 p-6" />
      </div>
    );
  }

  if (!id.startsWith("sample-") && gigQuery.isError) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6 px-1 py-4 sm:px-0">
        <div className="rounded-2xl border border-dashed border-rose-200 dark:border-rose-900/40 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
          <MapPinBrokenIllustration size={72} className="mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-ink">
              Couldn&apos;t load gig details
            </h3>
            <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
              We couldn&apos;t connect to fetch this gig. Check your connection
              or return to the list.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => gigQuery.refetch()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink text-white px-4 py-2 text-xs font-bold hover:bg-black transition cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => navigate("/gigs-jobs")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-xs font-bold text-gray-700 hover:bg-gray-100 transition cursor-pointer dark:border-white/10 dark:text-ink"
            >
              Back to Gigs &amp; Jobs
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!gig) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6 px-1 py-4 sm:px-0 text-center py-12">
        <p className="text-sm text-gray-500">Gig not found.</p>
        <button
          type="button"
          onClick={() => navigate("/gigs-jobs")}
          className="mt-3 text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
        >
          Back to Gigs &amp; Jobs
        </button>
      </div>
    );
  }

  const applications: PostedGigApplication[] = gig.applications || [];
  const hasApplicants =
    (gig.applicantCount || 0) > 0 || applications.length > 0;
  const canEdit =
    (gig.status === "open" || gig.status === "unfunded") && !hasApplicants;
  const submittedApp = applications.find(
    (a) => a.status === "submitted" && a.submissionProof,
  );
  const assignedApp = applications.find(
    (a) =>
      a.status === "accepted" ||
      a.status === "submitted" ||
      a.status === "completed",
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-1 py-1 sm:px-0">
      {/* ── MAIN GIG OVERVIEW CARD ── */}
      <div className="rounded-2xl border border-gray-200/80 bg-surface p-6 sm:p-7 dark:border-white/10 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-3 flex-1 min-w-0">
            {/* Badges */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center rounded-full bg-orange-50 px-3 py-0.5 text-xs font-semibold text-orange-700 border border-orange-200/60 dark:bg-orange-950/40 dark:text-orange-400 dark:border-orange-800/40">
                {GIG_CATEGORY[gig.category] || "Custom task"}
              </span>
              <StatusBadge status={gig.status} />
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center rounded-[12px] bg-[#FF6B00] px-3 py-1 text-xs font-bold text-white cursor-pointer"
                >
                  Edit
                </button>
              )}
              {hasApplicants &&
                (gig.status === "open" || gig.status === "unfunded") && (
                  <span className="text-xs text-gray-500 dark:text-ink/60">
                    Editing is closed. Someone has applied.
                  </span>
                )}
            </div>

            {/* Title */}
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-ink leading-tight">
              {gig.title}
            </h1>

            {/* Metadata row */}
            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-ink/60 flex-wrap">
              <span className="flex items-center gap-1">
                <MapPin size={14} className="shrink-0 text-gray-400" />
                <span>
                  {gig.location}{" "}
                  {gig.workMode === "remote" ? "(Remote)" : "(On-site)"}
                </span>
              </span>
              <span>·</span>
              <span className="flex items-center gap-1">
                <Clock size={14} className="shrink-0 text-gray-400" />
                <span>Posted {timeAgo(gig.createdAt)}</span>
              </span>
              <span>·</span>
              <span>Deadline: {formatDeadline(gig.deadline)}</span>
              <span>·</span>
              <span className="flex items-center gap-1 font-medium text-gray-700 dark:text-ink/80">
                <Users size={14} className="shrink-0 text-gray-400" />
                <span>{gig.applicantCount || applications.length} applied</span>
              </span>
            </div>
          </div>

          {/* Bounty Box */}
          <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-gray-50/50 dark:bg-white/[0.02] p-4 lg:p-5 text-left lg:text-right shrink-0 min-w-[200px]">
            <div className="text-[11px] font-bold tracking-wider text-gray-400 dark:text-ink/40 uppercase">
              BOUNTY (ESCROW)
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
              {formatNaira(gig.rewardKobo)}
            </div>
            <div className="text-xs text-gray-500 dark:text-ink/60 mt-0.5">
              {gig.rewardType === "milestone" && gig.milestones?.length
                ? `${gig.milestones.length} milestone${gig.milestones.length === 1 ? "" : "s"}, paid together on approval`
                : "One payout on approval"}
            </div>
            {gig.status === "open" && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelAndRefund}
                className="mt-3 inline-flex items-center rounded-xl border border-gray-200 px-3.5 py-1.5 text-xs font-bold text-ink cursor-pointer disabled:opacity-50 dark:border-white/10"
              >
                {cancelling ? "Cancelling…" : "Cancel and refund"}
              </button>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="pt-4 border-t border-gray-100 dark:border-white/5 space-y-1.5">
          <div className="text-xs font-bold text-gray-400 dark:text-ink/40 tracking-wider uppercase">
            INSTRUCTIONS &amp; WHAT “DONE” LOOKS LIKE
          </div>
          <p className="text-xs sm:text-sm text-gray-700 dark:text-ink/80 leading-relaxed whitespace-pre-wrap">
            {gig.description}
          </p>
        </div>

        {gig.rewardType === "milestone" &&
          (gig.milestones?.length ?? 0) > 0 && (
            <div className="pt-4 border-t border-gray-100 dark:border-white/5 space-y-2.5">
              <div className="text-xs font-bold text-gray-400 dark:text-ink/40 tracking-wider uppercase">
                Milestones
              </div>
              <ol className="space-y-2">
                {gig.milestones?.map((milestone, index) => (
                  <li
                    key={`${milestone.title}-${index}`}
                    className="flex items-start justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-2.5 dark:border-white/5 dark:bg-white/[0.02]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {index + 1}. {milestone.title}
                      </p>
                      {milestone.completed && (
                        <p className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          Done
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-sm font-bold text-ink">
                      {formatNaira(milestone.amountKobo)}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="text-xs text-gray-500 dark:text-ink/60">
                These are funded together. The full bounty is sent when you
                approve the work.
              </p>
            </div>
          )}

        {(gig.proposalAsks?.experience?.enabled ||
          gig.proposalAsks?.portfolio?.enabled) && (
          <div className="pt-4 border-t border-gray-100 dark:border-white/5 space-y-2.5">
            <div className="text-xs font-bold text-gray-400 dark:text-ink/40 tracking-wider uppercase">
              Proposal requirements
            </div>
            <ul className="space-y-2 text-sm text-ink">
              {gig.proposalAsks?.experience?.enabled && (
                <li>
                  <span className="font-semibold">Relevant experience. </span>
                  <span className="text-gray-600 dark:text-ink/75">
                    {gig.proposalAsks.experience.instruction}
                  </span>
                </li>
              )}
              {gig.proposalAsks?.portfolio?.enabled && (
                <li>
                  <span className="font-semibold">
                    Past work (
                    {gig.proposalAsks.portfolio.format === "image"
                      ? `${gig.proposalAsks.portfolio.maxImages || DEFAULT_PORTFOLIO_IMAGES} photos`
                      : "links"}
                    ).{" "}
                  </span>
                  <span className="text-gray-600 dark:text-ink/75">
                    {gig.proposalAsks.portfolio.instruction}
                  </span>
                </li>
              )}
            </ul>
          </div>
        )}

        <div className="pt-4 border-t border-gray-100 dark:border-white/5 space-y-2.5">
          <div className="text-xs font-bold text-gray-400 dark:text-ink/40 tracking-wider uppercase">
            Proof of work
          </div>
          <p className="text-sm text-ink">
            {proofRequirementSentence(gig.proofAsks)}
          </p>
        </div>

        {(gig.requiredSkills?.length ?? 0) > 0 && (
          <div className="pt-4 border-t border-gray-100 dark:border-white/5 space-y-2.5">
            <div className="text-xs font-bold text-gray-400 dark:text-ink/40 tracking-wider uppercase">
              Skills
            </div>
            <div className="flex flex-wrap gap-2">
              {gig.requiredSkills?.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold text-ink dark:border-white/10 dark:bg-white/5"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── PROOF SUBMISSION BANNER (WHEN PROOF IS IN) ── */}
      {submittedApp &&
        submittedApp.submissionProof &&
        gig.status !== "completed" && (
          <div className="rounded-2xl border-2 border-orange-500/80 bg-surface p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <FileText size={18} weight="bold" />
                </div>
                <div className="text-sm sm:text-base font-bold text-ink">
                  Proof submitted by {submittedApp.buyerName || "Buyer"}
                </div>
              </div>

              <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40">
                Waiting for approval
              </span>
            </div>

            <p className="text-xs sm:text-sm text-gray-700 dark:text-ink/80 leading-relaxed bg-gray-50/70 dark:bg-white/[0.02] p-3.5 rounded-xl border border-gray-100 dark:border-white/5 italic">
              &ldquo;{submittedApp.submissionProof.notes}&rdquo;
            </p>

            {submittedApp.submissionProof.photos &&
              submittedApp.submissionProof.photos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {submittedApp.submissionProof.photos.map((photo) => (
                    <a
                      key={photo}
                      href={photo}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={optimizedImageUrl(photo)}
                        alt="Proof"
                        className="h-16 w-16 rounded-lg object-cover border border-gray-200 dark:border-white/10"
                      />
                    </a>
                  ))}
                </div>
              )}

            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-ink/60 flex-wrap">
              {submittedApp.submissionProof.links &&
                submittedApp.submissionProof.links.length > 0 &&
                submittedApp.submissionProof.links.map((link) => (
                  <a
                    key={link}
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-white/10 text-ink font-medium hover:underline break-all"
                  >
                    <Folder size={14} className="shrink-0 text-orange-500" />
                    <span>{link.replace(/^https?:\/\//, "")}</span>
                  </a>
                ))}
              <span>
                Submitted{" "}
                {submittedApp.submissionProof.submittedAt
                  ? timeAgo(submittedApp.submissionProof.submittedAt)
                  : "recently"}
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={
                    approveMutation.isPending || declineMutation.isPending
                  }
                  onClick={handleApprove}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#9A3412] hover:bg-[#7c2d12] text-white font-bold px-5 py-2.5 text-xs sm:text-sm shadow-xs transition active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle size={16} weight="bold" />
                  <span>
                    {approveMutation.isPending
                      ? "Releasing bounty…"
                      : "Approve and release bounty"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={
                    approveMutation.isPending || declineMutation.isPending
                  }
                  onClick={() => setShowDecline((open) => !open)}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-surface px-5 py-2.5 text-xs sm:text-sm font-bold text-ink hover:bg-gray-50 cursor-pointer disabled:opacity-50 dark:border-white/10 dark:hover:bg-white/5"
                >
                  Cancel this proof
                </button>
              </div>

              {showDecline && (
                <form
                  className="space-y-3 rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.02]"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (declineReason.trim().length < 10) {
                      toast.error(
                        "Say why this proof is being cancelled, in at least 10 characters.",
                      );
                      return;
                    }
                    if (id.startsWith("sample-")) {
                      toast.success(
                        reopenGig
                          ? "Proof cancelled. The gig is open for proposals again."
                          : "Proof cancelled. The buyer can send proof again.",
                      );
                      setShowDecline(false);
                      return;
                    }
                    declineMutation.mutate({
                      reason: declineReason.trim(),
                      reopen: reopenGig,
                    });
                  }}
                >
                  <label
                    className="block text-xs font-bold text-ink"
                    htmlFor="decline-reason"
                  >
                    Why is this proof being cancelled?
                  </label>
                  <textarea
                    id="decline-reason"
                    required
                    rows={3}
                    value={declineReason}
                    onChange={(event) => setDeclineReason(event.target.value)}
                    placeholder="What was missing or wrong, so the buyer knows what to fix"
                    className="w-full resize-none rounded-xl border border-gray-200 bg-surface p-3 text-sm text-ink placeholder:text-gray-400 focus:border-orange-500 focus:outline-none dark:border-white/10"
                  />
                  <label className="flex items-start gap-2 text-sm text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reopenGig}
                      onChange={(event) => setReopenGig(event.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded accent-[#FF6B00]"
                    />
                    <span>
                      Reopen this gig
                      <span className="mt-0.5 block text-xs font-normal text-gray-500 dark:text-ink/60">
                        {reopenGig
                          ? "The buyer is unassigned and proposals are open again."
                          : "The buyer keeps the gig and can send proof again."}
                      </span>
                    </span>
                  </label>
                  <button
                    type="submit"
                    disabled={declineMutation.isPending}
                    className="inline-flex items-center rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                  >
                    {declineMutation.isPending ? "Cancelling…" : "Cancel proof"}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

      {/* ── APPLICANTS SECTION ── */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm sm:text-base font-bold text-ink">
            Applicants ({applications.length})
          </h2>
          <span className="text-xs text-gray-500 dark:text-ink/60">
            {gig.status === "submitted" && assignedApp
              ? `${assignedApp.buyerName || "Buyer"} is assigned and submitted proof.`
              : gig.status === "assigned" && assignedApp
                ? `${assignedApp.buyerName || "Buyer"} is assigned and in progress.`
                : gig.status === "completed"
                  ? "Bounty released and task completed."
                  : "Review proposals and assign a buyer to start work."}
          </span>
        </div>

        {applications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 dark:border-white/10 bg-surface p-8 text-center text-xs sm:text-sm text-gray-500">
            No proposals submitted yet. Buyers will review your bounty and
            submit their pitches here.
          </div>
        ) : (
          <div className="space-y-3">
            {applications.map((app) => {
              const open = openApplicantId === app.id;
              const panelId = `applicant-panel-${app.id}`;
              return (
                <div
                  key={app.id}
                  className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface shadow-xs transition-all"
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() =>
                      setOpenApplicantId((current) =>
                        current === app.id ? null : app.id,
                      )
                    }
                    className="flex w-full items-center justify-between gap-3 p-4 sm:p-5 text-left cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-ink font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden border border-gray-200/60 dark:border-white/10">
                        {app.buyerAvatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={optimizedImageUrl(app.buyerAvatar)}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getTwoInitials(app.buyerName || "Buyer")
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm sm:text-base font-bold text-ink">
                            {app.buyerName || "Buyer"}
                          </span>
                          <StatusBadge status={app.status} />
                        </div>
                        <div className="text-xs text-gray-500 dark:text-ink/60 mt-0.5">
                          Starts {app.startWhen || "unspecified"} · Est.{" "}
                          {app.proposedDuration}
                          {app.canAttend ? " · Can be on site" : ""}
                          {" · "}Applied {timeAgo(app.createdAt)}
                        </div>
                      </div>
                    </div>
                    <CaretDown
                      size={16}
                      className={cn(
                        "shrink-0 text-gray-400 transition-transform",
                        open && "rotate-180",
                      )}
                    />
                  </button>

                  {open && (
                    <div
                      id={panelId}
                      className="space-y-2.5 border-t border-gray-100 px-4 pb-4 sm:px-5 sm:pb-5 pt-3 dark:border-white/5"
                    >
                      <p className="text-xs sm:text-sm text-gray-600 dark:text-ink/75 leading-relaxed">
                        {app.pitch}
                      </p>

                      {(app.experience ||
                        app.approach ||
                        app.portfolioLinks?.length ||
                        app.portfolioImages?.length ||
                        app.contactPhone) && (
                        <div className="space-y-2 text-xs sm:text-sm text-gray-600 dark:text-ink/75">
                          {app.experience && (
                            <p>
                              <span className="font-semibold text-ink">
                                Experience.{" "}
                              </span>
                              {app.experience}
                            </p>
                          )}
                          {app.approach && (
                            <p>
                              <span className="font-semibold text-ink">
                                How I&apos;ll do it:{" "}
                              </span>
                              {app.approach}
                            </p>
                          )}
                          {app.portfolioImages &&
                            app.portfolioImages.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {app.portfolioImages.map((photo) => (
                                  <a
                                    key={photo}
                                    href={photo}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={optimizedImageUrl(photo)}
                                      alt="Past work"
                                      className="h-16 w-16 rounded-lg object-cover border border-gray-200 dark:border-white/10"
                                    />
                                  </a>
                                ))}
                              </div>
                            )}
                          {app.portfolioLinks &&
                            app.portfolioLinks.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {app.portfolioLinks.map((link) => (
                                  <a
                                    key={link}
                                    href={link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-semibold text-[#FF6B00] hover:underline break-all"
                                  >
                                    {link.replace(/^https?:\/\//, "")}
                                  </a>
                                ))}
                              </div>
                            )}
                          {app.contactPhone && (
                            <p>
                              <span className="font-semibold text-ink">
                                Phone.{" "}
                              </span>
                              {app.contactPhone}
                            </p>
                          )}
                        </div>
                      )}

                      {app.proofRejection?.reason && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                          <span className="font-semibold">
                            Proof cancelled:{" "}
                          </span>
                          {app.proofRejection.reason}
                        </div>
                      )}

                      {app.submissionProof?.notes && (
                        <div className="space-y-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-xl border border-amber-200/60 dark:border-amber-800/40">
                          <div className="flex items-start gap-2">
                            <FileText
                              size={15}
                              className="shrink-0 mt-0.5 text-amber-600"
                            />
                            <span>{app.submissionProof.notes}</span>
                          </div>
                          {app.submissionProof.photos &&
                            app.submissionProof.photos.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {app.submissionProof.photos.map((photo) => (
                                  <a
                                    key={photo}
                                    href={photo}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={optimizedImageUrl(photo)}
                                      alt="Proof"
                                      className="h-16 w-16 rounded-lg object-cover border border-amber-200/80 dark:border-amber-800/40"
                                    />
                                  </a>
                                ))}
                              </div>
                            )}
                          {app.submissionProof.links &&
                            app.submissionProof.links.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {app.submissionProof.links.map((link) => (
                                  <a
                                    key={link}
                                    href={link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-semibold text-[#FF6B00] hover:underline break-all"
                                  >
                                    {link.replace(/^https?:\/\//, "")}
                                  </a>
                                ))}
                              </div>
                            )}
                        </div>
                      )}

                      {gig.status === "open" && app.status === "pending" && (
                        <div className="pt-1">
                          <button
                            type="button"
                            disabled={assignMutation.isPending}
                            onClick={() => handleAssign(app.id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#FF6B00] hover:bg-orange-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer disabled:opacity-50"
                          >
                            <span>
                              {assignMutation.isPending &&
                              assignMutation.variables === app.id
                                ? "Assigning…"
                                : "Assign this buyer"}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <VendorPostGigModal
        open={editing}
        gig={gig}
        onClose={() => setEditing(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({
            queryKey: queryKeys.opportunities.gigDetail(id),
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.opportunities.gigs,
          });
        }}
      />
    </div>
  );
}
