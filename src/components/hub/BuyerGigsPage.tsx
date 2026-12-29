"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BadgeCheckIcon,
  BriefcaseIcon,
  BriefcaseIllustration,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  GigTaskIllustration,
  MailIcon,
  MapPinBrokenIllustration,
  SearchIcon,
  ShieldIcon,
  UploadIcon,
  ZapIcon,
} from "@/components/icons";
import {
  Camera,
  CheckCircle,
  ClipboardText,
  Clock,
  Lightning,
  MapPin,
  MegaphoneSimple,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
  X,
} from "@/components/icons/material";
import {
  BarChartIcon as BarChart3,
  CheckCircleIcon as CheckCircle2,
  CrownIcon as Trophy,
} from "@/components/icons";
import {
  uploadProductMedia,
  validateImageFile,
  optimizedImageUrl,
} from "@/lib/cloudinary";
import { useNavigation } from "@/components/hub/HubNavigationProgressContext";
import { useRealtimePollInterval } from "@/hooks/useRealtime";
import { modalScrimClass } from "@/lib/modalScrim";
import { useBuyerStore } from "@/store/buyerStore";
import { queryKeys } from "@/lib/query-keys";
import { cn, formatNaira, timeAgo } from "@/lib/utils";
import {
  fetchHubGigs,
  fetchMyBuyerGigs,
  hubPageQueryOptions,
} from "@/services/hub";
import { fetchOpenJobs } from "@/services/opportunities";
import {
  BuyerPayoutField,
  useBuyerPayoutAccount,
} from "@/components/hub/BuyerPayoutCard";
import { DEFAULT_PORTFOLIO_IMAGES } from "@/lib/gigPortfolio";
import { DEFAULT_PROOF_PHOTOS, proofRequirementSentence } from "@/lib/gigProof";
import type { HubBuyerGigItem, HubGigItem } from "@/types/hub";
import type { JobPosting } from "@/types/opportunity";

const GIG_CATEGORIES = [
  { id: "all", label: "All", icon: Lightning },
  { id: "audit_kyc", label: "KYC & storefront audit", icon: ShieldCheck },
  { id: "photography_media", label: "Photography & media", icon: Camera },
  { id: "delivery_logistics", label: "Delivery & logistics", icon: Truck },
  { id: "technical_service", label: "Technical & installation", icon: Wrench },
  {
    id: "marketing_promotion",
    label: "Marketing & promotion",
    icon: MegaphoneSimple,
  },
  { id: "custom", label: "Custom task", icon: ClipboardText },
];

const GIG_CATEGORY_LABELS: Record<string, string> = {
  audit_kyc: "KYC & storefront audit",
  photography_media: "Photography & media",
  delivery_logistics: "Delivery & logistics",
  technical_service: "Technical & installation",
  marketing_promotion: "Marketing & promotion",
  custom: "Custom task",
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

export function BuyerGigsPage() {
  const { navigate } = useNavigation();
  const queryClient = useQueryClient();
  const buyer = useBuyerStore((s) => s.buyer);
  const buyerName = buyer?.name?.trim() || buyer?.email || "Buyer";

  // Top level tabs: Gigs vs Jobs
  const [topTab, setTopTab] = useState<"gigs" | "jobs">("gigs");

  // Gigs sub-views: Explore Tasks vs My Tasks
  const [gigsSubTab, setGigsSubTab] = useState<"explore" | "mine">("explore");

  // Filters for Explore Tasks
  const [modeFilter, setModeFilter] = useState<"all" | "remote" | "on-site">(
    "all",
  );
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Filters for My Tasks
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "submitted" | "completed"
  >("all");

  // Sub-modal states
  const [selectedGigToApply, setSelectedGigToApply] =
    useState<HubGigItem | null>(null);
  const [selectedGigToSubmit, setSelectedGigToSubmit] =
    useState<HubBuyerGigItem | null>(null);
  // What changed on the gig while the proposal form is open. Shown inside the
  // form, since a toast would vanish before the buyer reads it.
  const [gigNotice, setGigNotice] = useState<"updated" | "closed" | null>(null);

  // Form states for application
  const [pitch, setPitch] = useState("");
  const [experience, setExperience] = useState("");
  const [approach, setApproach] = useState("");
  const [portfolioLinks, setPortfolioLinks] = useState("");
  const [portfolioImages, setPortfolioImages] = useState<string[]>([]);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [portfolioUploadError, setPortfolioUploadError] = useState<
    string | null
  >(null);
  const portfolioFileRef = useRef<HTMLInputElement>(null);
  // After the OS file picker closes, a leftover click can land on the modal
  // backdrop and close the form. Ignore that click for a moment.
  const ignoreApplyBackdropClose = useRef(false);
  const [startWhen, setStartWhen] = useState("");
  const [canAttend, setCanAttend] = useState(false);
  const [duration, setDuration] = useState("Within 24 hours");
  const [contactPhone, setContactPhone] = useState("");
  const [submittingApply, setSubmittingApply] = useState(false);

  // Form states for proof submission
  const [proofNotes, setProofNotes] = useState("");
  const [proofLink, setProofLink] = useState("");
  const [proofPhotos, setProofPhotos] = useState<string[]>([]);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofUploadError, setProofUploadError] = useState<string | null>(null);
  const proofFileRef = useRef<HTMLInputElement>(null);
  const ignoreProofBackdropClose = useRef(false);
  const [submittingProof, setSubmittingProof] = useState(false);
  const payoutAccount = useBuyerPayoutAccount();
  const pollMs = useRealtimePollInterval();

  // 1. Fetch available open gigs
  const {
    data: exploreData,
    isLoading: loadingExplore,
    isError: errorExplore,
    refetch: refetchExplore,
  } = useQuery({
    queryKey: queryKeys.hub.gigs.explore(
      modeFilter,
      searchQuery,
      selectedCategory,
    ),
    queryFn: () =>
      fetchHubGigs({
        workMode: modeFilter,
        search: searchQuery,
        category: selectedCategory,
      }),
    ...hubPageQueryOptions,
    refetchInterval: pollMs,
    refetchOnWindowFocus: true,
  });

  // 2. Fetch my buyer gigs & won tasks
  const {
    data: myGigsData,
    isLoading: loadingMyGigs,
    isError: errorMyGigs,
    refetch: refetchMyGigs,
  } = useQuery({
    queryKey: queryKeys.hub.gigs.mine,
    queryFn: fetchMyBuyerGigs,
    ...hubPageQueryOptions,
    refetchInterval: pollMs,
    refetchOnWindowFocus: true,
  });

  const {
    data: jobsData,
    isLoading: loadingJobs,
    isError: errorJobs,
    refetch: refetchJobs,
  } = useQuery({
    queryKey: queryKeys.opportunities.openJobs,
    queryFn: fetchOpenJobs,
    ...hubPageQueryOptions,
  });

  const availableGigs = exploreData ?? [];

  // A different gig (or none) starts with a clean slate.
  const applyGigId = selectedGigToApply?.id;
  useEffect(() => {
    setGigNotice(null);
    setPortfolioImages([]);
    setUploadingPortfolio(false);
    setPortfolioUploadError(null);
  }, [applyGigId]);

  // The proposal form follows the gig it was opened for. If the vendor changes
  // that gig meanwhile, the form takes the new details, keeps what the buyer
  // has typed, and says so inside the form. If the gig closes, the form stays
  // so the draft isn't lost, and sending is blocked.
  useEffect(() => {
    if (!selectedGigToApply || !exploreData) return;
    const latest = exploreData.find((gig) => gig.id === selectedGigToApply.id);
    if (!latest || latest.status !== "open") {
      setGigNotice("closed");
      return;
    }
    setGigNotice((current) => (current === "closed" ? null : current));
    const changed =
      JSON.stringify([
        latest.title,
        latest.description,
        latest.workMode,
        latest.location,
        latest.proposalAsks,
        latest.proofAsks,
      ]) !==
      JSON.stringify([
        selectedGigToApply.title,
        selectedGigToApply.description,
        selectedGigToApply.workMode,
        selectedGigToApply.location,
        selectedGigToApply.proposalAsks,
        selectedGigToApply.proofAsks,
      ]);
    if (changed) {
      setSelectedGigToApply(latest);
      setGigNotice("updated");
    }
  }, [exploreData, selectedGigToApply]);

  const myGigs = myGigsData?.gigs ?? [];
  // My Tasks is only gigs the vendor awarded. A proposal that is still
  // waiting, or was turned down, stays on Explore as Applied.
  const wonGigs = useMemo(
    () =>
      myGigs.filter(
        (gig) =>
          gig.status === "accepted" ||
          gig.status === "submitted" ||
          gig.status === "completed",
      ),
    [myGigs],
  );
  const metrics = myGigsData?.metrics ?? {
    totalWon: 0,
    activeTasks: 0,
    completedTasks: 0,
    totalEarnedKobo: 0,
  };

  const filteredMyGigs = useMemo(() => {
    if (statusFilter === "all") return wonGigs;
    if (statusFilter === "active")
      return wonGigs.filter((g) => g.status === "accepted");
    if (statusFilter === "submitted")
      return wonGigs.filter((g) => g.status === "submitted");
    if (statusFilter === "completed")
      return wonGigs.filter((g) => g.status === "completed");
    return wonGigs;
  }, [wonGigs, statusFilter]);

  const openJobs = jobsData ?? [];

  const proofGigId = selectedGigToSubmit?.gigId;
  useEffect(() => {
    setProofNotes("");
    setProofLink("");
    setProofPhotos([]);
    setUploadingProof(false);
    setProofUploadError(null);
  }, [proofGigId]);

  const proofAsks = selectedGigToSubmit?.proofAsks ?? null;
  const proofPhotosRequired = Boolean(proofAsks?.photos?.enabled);
  const proofLinkRequired = Boolean(proofAsks?.link?.enabled);
  // A gig with no saved choice still accepts a link, and does not require one.
  const showProofLink = proofLinkRequired || !proofAsks;
  const maxProofPhotos = proofAsks?.photos?.maxImages || DEFAULT_PROOF_PHOTOS;

  // How many past-work photos this proposal must include. Older gigs have no
  // value saved, so they use the default. Fewer than this cannot be sent.
  const maxPortfolioImages =
    selectedGigToApply?.proposalAsks?.portfolio?.maxImages ||
    DEFAULT_PORTFOLIO_IMAGES;

  const showPortfolioUploadError = (message: string) => {
    setPortfolioUploadError(message);
    toast.error(message);
  };

  const uploadPortfolioPhotos = async (files: File[]) => {
    if (!files.length) return;
    const limitText = `${maxPortfolioImages} photo${maxPortfolioImages === 1 ? "" : "s"}`;
    const room = maxPortfolioImages - portfolioImages.length;
    if (room <= 0) {
      showPortfolioUploadError(
        `This gig takes up to ${limitText}. Remove one to add another.`,
      );
      return;
    }
    const selected = files;
    if (selected.length > room) {
      const skipped = selected.length - room;
      showPortfolioUploadError(
        `This gig takes up to ${limitText}. You selected ${selected.length}, so ${skipped} ${skipped === 1 ? "was" : "were"} not added.`,
      );
    } else {
      setPortfolioUploadError(null);
    }
    const batch = selected.slice(0, room);
    setUploadingPortfolio(true);
    try {
      const urls: string[] = [];
      for (const file of batch) {
        const problem = validateImageFile(file);
        if (problem) {
          showPortfolioUploadError(problem);
          continue;
        }
        urls.push(await uploadProductMedia(file, "velte/gig-portfolio"));
      }
      if (urls.length) {
        setPortfolioImages((current) =>
          [...current, ...urls].slice(0, maxPortfolioImages),
        );
      }
    } catch (err) {
      showPortfolioUploadError(
        err instanceof Error ? err.message : "Couldn't upload that photo.",
      );
    } finally {
      setUploadingPortfolio(false);
    }
  };

  const showProofUploadError = (message: string) => {
    setProofUploadError(message);
    toast.error(message);
  };

  const uploadProofPhotos = async (files: File[]) => {
    if (!files.length || !proofPhotosRequired) return;
    const limitText = `${maxProofPhotos} photo${maxProofPhotos === 1 ? "" : "s"}`;
    const room = maxProofPhotos - proofPhotos.length;
    if (room <= 0) {
      showProofUploadError(
        `This gig asks for ${limitText}. Remove one to add another.`,
      );
      return;
    }
    if (files.length > room) {
      const skipped = files.length - room;
      showProofUploadError(
        `This gig asks for ${limitText}. You selected ${files.length}, so ${skipped} ${skipped === 1 ? "was" : "were"} not added.`,
      );
    } else {
      setProofUploadError(null);
    }
    const batch = files.slice(0, room);
    setUploadingProof(true);
    try {
      const urls: string[] = [];
      for (const file of batch) {
        const problem = validateImageFile(file);
        if (problem) {
          showProofUploadError(problem);
          continue;
        }
        urls.push(await uploadProductMedia(file, "velte/gig-proof"));
      }
      if (urls.length) {
        setProofPhotos((current) =>
          [...current, ...urls].slice(0, maxProofPhotos),
        );
      }
    } catch (err) {
      showProofUploadError(
        err instanceof Error ? err.message : "Couldn't upload that photo.",
      );
    } finally {
      setUploadingProof(false);
    }
  };

  // Handle Apply Submission
  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGigToApply) return;
    if (gigNotice === "closed") return;
    if (pitch.trim().length < 10) {
      toast.error("Please write a pitch of at least 10 characters.");
      return;
    }
    if (!payoutAccount.data) {
      toast.error("Add the bank account we'll pay before you submit.");
      return;
    }
    if (!startWhen) {
      toast.error("Say when you can start.");
      return;
    }
    const needsAttendance =
      selectedGigToApply.workMode === "on-site" ||
      selectedGigToApply.workMode === "hybrid";
    if (needsAttendance && !canAttend) {
      toast.error("Confirm you can be at the gig location.");
      return;
    }
    const asks = selectedGigToApply.proposalAsks;
    if (asks?.experience?.enabled && experience.trim().length < 10) {
      toast.error("Add the experience this gig asks for.");
      return;
    }
    const portfolioFormat =
      asks?.portfolio?.format === "image" ? "image" : "link";
    const links = portfolioLinks
      .split(/[\n,]/)
      .map((link) => link.trim())
      .filter(Boolean);
    if (
      asks?.portfolio?.enabled &&
      portfolioFormat === "link" &&
      links.length === 0
    ) {
      toast.error("Add the past-work links this gig asks for.");
      return;
    }
    if (asks?.portfolio?.enabled && portfolioFormat === "image") {
      if (portfolioImages.length !== maxPortfolioImages) {
        const noun = maxPortfolioImages === 1 ? "photo" : "photos";
        toast.error(
          `This gig asks for ${maxPortfolioImages} past-work ${noun}. You added ${portfolioImages.length}.`,
        );
        return;
      }
    }
    if (uploadingPortfolio) {
      toast.error("Wait for the photos to finish uploading.");
      return;
    }

    setSubmittingApply(true);
    try {
      const res = await fetch(`/api/hub/gigs/${selectedGigToApply.id}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pitch: pitch.trim(),
          proposedDuration: duration,
          contactPhone: contactPhone.trim() || undefined,
          experience: asks?.experience?.enabled ? experience.trim() : "",
          approach: approach.trim(),
          portfolioLinks:
            asks?.portfolio?.enabled && portfolioFormat === "link" ? links : [],
          portfolioImages:
            asks?.portfolio?.enabled && portfolioFormat === "image"
              ? portfolioImages
              : [],
          startWhen,
          canAttend: needsAttendance ? true : undefined,
        }),
      });

      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(resData?.error || "Failed to submit proposal");
      }

      toast.success(
        "Proposal submitted! The vendor will review your application.",
      );
      setSelectedGigToApply(null);
      setPitch("");
      setExperience("");
      setApproach("");
      setPortfolioLinks("");
      setPortfolioImages([]);
      setStartWhen("");
      setCanAttend(false);
      setDuration("Within 24 hours");
      setContactPhone("");
      void queryClient.invalidateQueries({ queryKey: ["hub", "gigs"] });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error applying for gig",
      );
    } finally {
      setSubmittingApply(false);
    }
  };

  // Handle Proof Submission
  const handleProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGigToSubmit) return;
    if (proofNotes.trim().length < 5) {
      toast.error(
        "Add a note of at least 5 characters about the work you completed.",
      );
      return;
    }
    if (proofPhotosRequired && proofPhotos.length !== maxProofPhotos) {
      const noun = maxProofPhotos === 1 ? "photo" : "photos";
      toast.error(
        `This gig asks for ${maxProofPhotos} proof ${noun}. You added ${proofPhotos.length}.`,
      );
      return;
    }
    if (uploadingProof) {
      toast.error("Wait for the photos to finish uploading.");
      return;
    }
    if (proofLinkRequired && !proofLink.trim()) {
      toast.error("Add the proof link this gig asks for.");
      return;
    }

    setSubmittingProof(true);
    try {
      const res = await fetch(
        `/api/hub/gigs/${selectedGigToSubmit.gigId}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            notes: proofNotes.trim(),
            photos: proofPhotosRequired ? proofPhotos : [],
            links: showProofLink && proofLink.trim() ? [proofLink.trim()] : [],
          }),
        },
      );

      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(resData?.error || "Failed to submit proof of work");
      }

      toast.success(
        "Proof submitted. The bounty is sent to your bank account when the vendor approves it.",
      );
      setSelectedGigToSubmit(null);
      setProofNotes("");
      setProofLink("");
      setProofPhotos([]);
      void queryClient.invalidateQueries({ queryKey: ["hub", "gigs"] });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Error submitting proof",
      );
    } finally {
      setSubmittingProof(false);
    }
  };

  return (
    <div className="w-full">
      <section className="relative w-full overflow-hidden bg-[#16120E] text-white">
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[62%] md:block lg:w-[54%]">
          <Image
            src="/hub/gigs-hero.jpg"
            alt=""
            fill
            priority
            sizes="54vw"
            className="object-cover object-[center_30%]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#16120E_0%,rgba(22,18,14,0.82)_28%,rgba(22,18,14,0.35)_62%,rgba(22,18,14,0.12)_100%)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16120E]/35 via-transparent to-[#16120E]/20" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <div className="max-w-xl space-y-4 sm:space-y-5 text-center sm:text-left lg:max-w-[34rem]">
            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-4xl lg:text-[2.75rem] font-black tracking-tight text-white leading-[1.12]">
                Paid Gigs to Earn Today. <br className="hidden sm:inline" />
                <span className="bg-gradient-to-r from-[#FF6B00] via-amber-400 to-[#FFA24C] bg-clip-text text-transparent">
                  Real Jobs to Grow Tomorrow.
                </span>
              </h1>

              <p className="text-xs sm:text-sm lg:text-base text-stone-300 leading-relaxed max-w-xl mx-auto sm:mx-0">
                Take on flexible task bounties — like storefront audits,
                showroom photo shoots, and express deliveries with
                escrow-guaranteed payouts — or land full-time, part-time, and
                contract employment roles with verified businesses across
                Nigeria.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl space-y-7 px-4 py-6 sm:px-6">
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="inline-flex items-center rounded-full bg-gray-100 dark:bg-white/5 p-1 border border-gray-200/60 dark:border-white/5">
            <button
              type="button"
              role="tab"
              aria-selected={topTab === "gigs"}
              onClick={() => setTopTab("gigs")}
              className={cn(
                "rounded-full px-5 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2",
                topTab === "gigs"
                  ? "bg-white dark:bg-surface text-ink shadow-xs"
                  : "text-gray-500 dark:text-ink/60 hover:text-ink",
              )}
            >
              <span>Gigs</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.2 text-xs font-bold",
                  topTab === "gigs"
                    ? "bg-orange-50 dark:bg-orange-950/40 text-[#FF6B00]"
                    : "bg-gray-200/60 dark:bg-white/10 text-gray-500 dark:text-ink/60",
                )}
              >
                {availableGigs.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={topTab === "jobs"}
              onClick={() => setTopTab("jobs")}
              className={cn(
                "rounded-full px-5 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2",
                topTab === "jobs"
                  ? "bg-white dark:bg-surface text-ink shadow-xs"
                  : "text-gray-500 dark:text-ink/60 hover:text-ink",
              )}
            >
              <span>Jobs</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.2 text-xs font-bold",
                  topTab === "jobs"
                    ? "bg-orange-50 dark:bg-orange-950/40 text-[#FF6B00]"
                    : "bg-gray-200/60 dark:bg-white/10 text-gray-500 dark:text-ink/60",
                )}
              >
                {openJobs.length}
              </span>
            </button>
          </div>
        </div>

        {topTab === "gigs" ? (
          <div className="space-y-6">
            {/* ═════════════════════════════════════════════════════════════════
              3. 4-CARD METRICS BAR
          ═══════════════════════════════════════════════════════════════════ */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {/* Metric 1 */}
              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-4 sm:p-5 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-ink/60">
                    Total Payouts Released
                  </span>
                  <Trophy size={16} className="text-[#FF6B00] shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-amber-700 dark:text-amber-400 tracking-tight mt-3 font-mono sm:font-sans">
                  {formatNaira(metrics.totalEarnedKobo)}
                </div>
              </div>

              {/* Metric 2 */}
              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-4 sm:p-5 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-ink/60">
                    Tasks Won
                  </span>
                  <BarChart3 size={16} className="text-gray-400 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-ink tracking-tight mt-3">
                  {metrics.totalWon}
                </div>
              </div>

              {/* Metric 3 */}
              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-4 sm:p-5 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-ink/60">
                    Active In Progress
                  </span>
                  <Clock size={16} className="text-gray-400 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-ink tracking-tight mt-3">
                  {metrics.activeTasks}
                </div>
              </div>

              {/* Metric 4 */}
              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-4 sm:p-5 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-ink/60">
                    Tasks Validated
                  </span>
                  <CheckCircle2
                    size={16}
                    className="text-emerald-500 shrink-0"
                  />
                </div>
                <div className="text-xl sm:text-2xl font-black text-ink tracking-tight mt-3">
                  {metrics.completedTasks}
                </div>
              </div>
            </div>

            {/* ═════════════════════════════════════════════════════════════════
              4. GIGS SUB-NAVIGATION TOGGLE (EXPLORE VS MY TASKS)
          ═══════════════════════════════════════════════════════════════════ */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setGigsSubTab("explore")}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                  gigsSubTab === "explore"
                    ? "bg-[#FF6B00] text-white shadow-xs"
                    : "bg-surface border border-gray-200 dark:border-white/10 text-gray-600 dark:text-ink/70 hover:border-orange-500/40",
                )}
              >
                Explore Tasks ({availableGigs.length})
              </button>

              <button
                type="button"
                onClick={() => setGigsSubTab("mine")}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                  gigsSubTab === "mine"
                    ? "bg-[#FF6B00] text-white shadow-xs"
                    : "bg-surface border border-gray-200 dark:border-white/10 text-gray-600 dark:text-ink/70 hover:border-orange-500/40",
                )}
              >
                My Tasks ({wonGigs.length})
              </button>
            </div>

            {gigsSubTab === "explore" ? (
              <div className="space-y-4">
                {/* ── SEARCH & FILTER CONTROLS BOX ── */}
                <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-4 sm:p-5 space-y-3 shadow-xs">
                  {/* Search Input */}
                  <div className="relative">
                    <SearchIcon
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      placeholder="Search tasks, e.g. 'audit', 'photography', 'dispatch'..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/5 pl-10 pr-4 text-xs sm:text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] transition-all"
                    />
                  </div>

                  {/* Work Mode Filters */}
                  <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {(["all", "on-site", "remote"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setModeFilter(mode)}
                        className={cn(
                          "px-3.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer capitalize whitespace-nowrap shrink-0",
                          modeFilter === mode
                            ? "bg-ink text-white dark:bg-white dark:text-black shadow-xs"
                            : "border border-gray-200 dark:border-white/10 text-gray-600 dark:text-ink/70 hover:border-gray-300 dark:hover:border-white/20",
                        )}
                      >
                        {mode === "all"
                          ? "All Modes"
                          : mode === "on-site"
                            ? "On-site"
                            : "Remote"}
                      </button>
                    ))}
                  </div>

                  {/* Category Filters with Icons */}
                  <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pt-0.5">
                    {GIG_CATEGORIES.map((cat) => {
                      const Icon = cat.icon;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={cn(
                            "px-3.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5",
                            selectedCategory === cat.id
                              ? "bg-orange-50 text-[#FF6B00] border border-orange-200 dark:bg-orange-950/40 dark:text-orange-400 dark:border-orange-800/40 font-bold"
                              : "border border-gray-200 dark:border-white/10 text-gray-600 dark:text-ink/70 hover:border-gray-300 dark:hover:border-white/20",
                          )}
                        >
                          <Icon
                            size={13}
                            weight={
                              selectedCategory === cat.id ? "fill" : "regular"
                            }
                          />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ── GIGS LISTING CARDS ── */}
                {loadingExplore ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-5 animate-pulse flex items-center justify-between gap-4"
                      >
                        <div className="space-y-2 flex-1">
                          <div className="h-4 w-1/2 bg-gray-200 dark:bg-white/10 rounded-md" />
                          <div className="h-3 w-1/3 bg-gray-100 dark:bg-white/5 rounded-md" />
                        </div>
                        <div className="h-8 w-24 bg-gray-200 dark:bg-white/10 rounded-xl" />
                      </div>
                    ))}
                  </div>
                ) : errorExplore ? (
                  <div className="rounded-2xl border border-dashed border-rose-200 dark:border-rose-900/40 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
                    <MapPinBrokenIllustration size={72} className="mx-auto" />
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-ink">
                        Couldn&apos;t load tasks
                      </h3>
                      <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
                        We couldn&apos;t connect to fetch available bounties.
                        Check your connection and try again.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => refetchExplore()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-ink text-white px-4 py-2 text-xs font-bold hover:bg-black transition cursor-pointer"
                    >
                      Try again
                    </button>
                  </div>
                ) : availableGigs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200/80 dark:border-white/10 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
                    <GigTaskIllustration size={72} className="mx-auto" />
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-ink">
                        No gigs matching your search
                      </h3>
                      <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
                        Try clearing your search query or switching categories
                        to discover other merchant tasks.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {availableGigs.map((gig) => {
                      const hasApplied = Boolean(
                        gig.hasApplied || gig.myApplicationStatus,
                      );
                      const categoryLabel =
                        GIG_CATEGORY_LABELS[gig.category] || "Custom task";
                      const workModeLabel =
                        gig.workMode === "remote" ? "Remote" : "On-site";

                      return (
                        <div
                          key={gig.id}
                          className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-4 sm:p-5 shadow-xs transition-all hover:border-gray-300 dark:hover:border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <h2 className="text-sm sm:text-base font-bold text-ink leading-snug tracking-tight">
                              {gig.title}
                            </h2>

                            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-ink/80">
                              <span>{gig.vendor.name}</span>
                              {gig.vendor.verified && (
                                <CheckCircle
                                  size={14}
                                  weight="fill"
                                  className="text-blue-500 shrink-0"
                                />
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-ink/60 flex-wrap">
                              <span>{categoryLabel}</span>
                              <span>·</span>
                              <span>{gig.location}</span>
                              <span>·</span>
                              <span>{workModeLabel}</span>
                              <span>·</span>
                              <span>
                                {gig.applicantCount || 0}{" "}
                                {gig.applicantCount === 1
                                  ? "applied"
                                  : "applied"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-white/5">
                            <div className="text-right">
                              <div className="text-sm sm:text-base font-extrabold text-ink tracking-tight">
                                {formatNaira(gig.rewardKobo)}
                              </div>
                              <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                                Open
                              </div>
                            </div>

                            {hasApplied ? (
                              <span className="inline-flex items-center gap-1 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-ink/70 border border-gray-200/80 dark:border-white/10 px-4 py-2 text-xs font-bold shrink-0">
                                <CheckIcon size={12} />
                                <span>Applied</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setSelectedGigToApply(gig)}
                                className="inline-flex items-center justify-center rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-bold px-5 py-2 text-xs shadow-xs transition active:scale-95 cursor-pointer shrink-0"
                              >
                                <span>Apply</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* ── MY TASKS SUB-VIEW ── */
              <div className="space-y-4">
                {/* Status Filter Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {(["all", "active", "submitted", "completed"] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-full text-xs font-bold capitalize transition-all cursor-pointer shrink-0",
                          statusFilter === st
                            ? "bg-ink text-white dark:bg-white dark:text-black shadow-xs"
                            : "bg-surface border border-gray-200 dark:border-white/10 text-gray-600 dark:text-ink/70 hover:border-gray-300",
                        )}
                      >
                        {st === "all"
                          ? `All My Gigs (${wonGigs.length})`
                          : st === "active"
                            ? `In Progress (${wonGigs.filter((g) => g.status === "accepted").length})`
                            : st === "submitted"
                              ? `Under Review (${wonGigs.filter((g) => g.status === "submitted").length})`
                              : `Completed & Paid (${wonGigs.filter((g) => g.status === "completed").length})`}
                      </button>
                    ),
                  )}
                </div>

                {loadingMyGigs ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-5 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredMyGigs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200/80 dark:border-white/10 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
                    <GigTaskIllustration size={72} className="mx-auto" />
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-ink">
                        No task records here
                      </h3>
                      <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
                        You haven&apos;t won a task yet. When a vendor picks
                        your proposal, it shows up here.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGigsSubTab("explore")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
                    >
                      <span>Explore Tasks</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredMyGigs.map((item) => {
                      const canSubmitProof = item.status === "accepted";
                      const isReview = item.status === "submitted";
                      const isCompleted = item.status === "completed";

                      return (
                        <div
                          key={item.applicationId}
                          className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-4 sm:p-5 shadow-xs transition-all space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <h2 className="text-sm sm:text-base font-bold text-ink">
                                {item.title}
                              </h2>
                              <p className="text-xs text-gray-500 dark:text-ink/60">
                                Vendor: {item.vendor.name} · {item.location}
                              </p>
                            </div>

                            <div className="flex items-center gap-3 self-start sm:self-auto">
                              <span className="text-sm sm:text-base font-extrabold text-ink">
                                {formatNaira(item.rewardKobo)}
                              </span>
                              <span
                                className={cn(
                                  "px-2.5 py-0.5 rounded-full text-xs font-semibold",
                                  item.status === "accepted"
                                    ? "bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300"
                                    : item.status === "submitted"
                                      ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300"
                                      : item.status === "completed"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                                        : "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300",
                                )}
                              >
                                {item.status === "accepted"
                                  ? "Assigned"
                                  : item.status === "submitted"
                                    ? "Under Review"
                                    : item.status === "completed"
                                      ? "Completed"
                                      : "Applied"}
                              </span>
                            </div>
                          </div>

                          {item.proofRejection?.reason && canSubmitProof && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                              <span className="font-semibold">
                                Proof cancelled:{" "}
                              </span>
                              {item.proofRejection.reason} Send a new proof when
                              it&apos;s ready.
                            </div>
                          )}

                          {/* Pitch Preview */}
                          <div className="rounded-xl bg-gray-50/70 dark:bg-white/[0.02] p-3 text-xs text-gray-600 dark:text-ink/75 border border-gray-100 dark:border-white/5 space-y-1">
                            <span className="font-semibold text-ink">
                              Your Pitch:{" "}
                            </span>
                            <span>{item.pitch}</span>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-white/5">
                            <span className="text-[11px] text-gray-400">
                              Applied {timeAgo(item.createdAt)}
                            </span>

                            <div className="flex items-center gap-2">
                              {canSubmitProof && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedGigToSubmit(item)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                                >
                                  <UploadIcon size={14} />
                                  <span>Submit Proof of Work</span>
                                </button>
                              )}

                              {isReview && (
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold dark:bg-amber-950/40 dark:text-amber-300">
                                  <ClockIcon size={13} />
                                  <span>Awaiting Vendor Verification</span>
                                </span>
                              )}

                              {isCompleted && (
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold dark:bg-emerald-950/40 dark:text-emerald-300">
                                  <BadgeCheckIcon size={13} />
                                  <span>Payout Released</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* ═════════════════════════════════════════════════════════════════
            5. JOBS TAB VIEW (2-COLUMN RESPONSIVE GRID)
        ═══════════════════════════════════════════════════════════════════ */
          <div className="space-y-4">
            {loadingJobs ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-5 animate-pulse"
                  />
                ))}
              </div>
            ) : errorJobs ? (
              <div className="rounded-2xl border border-dashed border-rose-200 dark:border-rose-900/40 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
                <MapPinBrokenIllustration size={72} className="mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-ink">
                    Couldn&apos;t load open jobs
                  </h3>
                  <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
                    We couldn&apos;t connect to fetch open employment roles.
                    Check your connection and try again.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refetchJobs()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-ink text-white px-4 py-2 text-xs font-bold hover:bg-black transition cursor-pointer"
                >
                  Try again
                </button>
              </div>
            ) : openJobs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200/80 dark:border-white/10 bg-surface p-8 sm:p-12 text-center space-y-4 shadow-xs">
                <BriefcaseIllustration size={72} className="mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-ink">
                    No open jobs at the moment
                  </h3>
                  <p className="mx-auto max-w-md text-xs sm:text-sm text-gray-500 dark:text-ink/60 leading-relaxed">
                    Verified merchants post full-time, part-time, and contract
                    roles here. Check back soon for new opportunities.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {openJobs.map((job) => (
                  <div
                    key={job.id}
                    className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-surface p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="text-base sm:text-lg font-bold text-ink leading-tight tracking-tight">
                          {job.title}
                        </h2>
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border",
                            job.status === "closed" ||
                              (Boolean(job.deadline) &&
                                new Date(job.deadline as string).getTime() <
                                  Date.now())
                              ? "bg-gray-100 text-gray-700 border-gray-200 dark:bg-white/15 dark:text-gray-800 dark:border-white/25"
                              : "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]",
                          )}
                        >
                          {job.status === "closed" ||
                          (Boolean(job.deadline) &&
                            new Date(job.deadline as string).getTime() <
                              Date.now())
                            ? "Closed"
                            : "Open"}
                        </span>
                      </div>

                      <div className="text-xs text-gray-500 dark:text-ink/60">
                        {job.business?.name || "Verified business"} ·{" "}
                        {job.location} ({job.workMode})
                      </div>

                      <div className="pt-2 text-xs sm:text-sm font-bold text-ink font-mono sm:font-sans">
                        {payLabel(job)}
                      </div>

                      <p className="pt-1 line-clamp-3 text-xs text-gray-600 dark:text-ink/70 leading-relaxed">
                        {job.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-gray-100 dark:border-white/5 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-ink/60 truncate max-w-[200px]">
                        {job.status === "closed" ||
                        (Boolean(job.deadline) &&
                          new Date(job.deadline as string).getTime() <
                            Date.now()) ? (
                          <span className="truncate">
                            No longer accepting applications
                          </span>
                        ) : (
                          <>
                            <MailIcon
                              size={14}
                              className="shrink-0 text-gray-400"
                            />
                            <span className="truncate">
                              {job.applicationEmail}
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/gigs-jobs/jobs/${job.id}`)}
                        className="inline-flex h-8 items-center rounded-[12px] bg-[#FF6B00] px-3.5 text-xs font-bold text-white hover:bg-orange-600 transition shadow-2xs cursor-pointer"
                      >
                        View More
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── APPLY FOR GIG MODAL ── */}
        {selectedGigToApply && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-proposal-title"
            className={cn(
              "fixed inset-0 z-50 h-dvh w-dvw flex items-center justify-center p-3 sm:p-5 overflow-y-auto",
              modalScrimClass(),
            )}
            onClick={(event) => {
              if (ignoreApplyBackdropClose.current) return;
              if (event.target !== event.currentTarget) return;
              if (!submittingApply) setSelectedGigToApply(null);
            }}
          >
            <div
              className="bg-surface w-full max-w-xl rounded-3xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3 bg-[#FFF4EC] px-5 py-4 sm:px-6 dark:bg-orange-950/40">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FF6B00] text-white">
                  <ZapIcon size={20} />
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <h2
                    id="submit-proposal-title"
                    className="text-lg font-bold tracking-tight text-ink"
                  >
                    Submit Proposal
                  </h2>
                  <p className="truncate text-xs text-gray-500 dark:text-ink/60">
                    {selectedGigToApply.title}
                    {" · "}
                    {formatNaira(selectedGigToApply.rewardKobo)} Escrow
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGigToApply(null)}
                  className="p-1 text-gray-500 hover:text-ink cursor-pointer"
                  aria-label="Close"
                >
                  <CloseIcon size={18} />
                </button>
              </div>

              <form
                onSubmit={handleApplySubmit}
                className="flex min-h-0 flex-col overflow-y-auto"
              >
                <div className="space-y-4 px-5 py-5 sm:px-6">
                  <p className="text-xs text-gray-500 dark:text-ink/60">
                    Proof of work:{" "}
                    {proofRequirementSentence(selectedGigToApply.proofAsks)}
                  </p>
                  {gigNotice && (
                    <div
                      role="status"
                      className={cn(
                        "flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 text-sm",
                        gigNotice === "closed"
                          ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
                          : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200",
                      )}
                    >
                      <p>
                        {gigNotice === "closed"
                          ? "This gig is no longer open for proposals. What you wrote is still here, but it can't be sent."
                          : "The vendor just updated this gig. Check the details below before you send."}
                      </p>
                      {gigNotice === "updated" && (
                        <button
                          type="button"
                          onClick={() => setGigNotice(null)}
                          className="shrink-0 text-xs font-bold underline cursor-pointer"
                        >
                          Got it
                        </button>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/80 px-3.5 py-3 dark:border-white/10 dark:bg-white/5">
                    <div className="flex min-w-0 items-center gap-2">
                      {buyer?.phoneVerified && (
                        <BadgeCheckIcon
                          size={16}
                          className="shrink-0 text-sky-600"
                        />
                      )}
                      <span className="truncate text-sm font-semibold text-ink">
                        {buyerName}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs text-gray-500 dark:text-ink/60">
                      {selectedGigToApply.workMode === "remote"
                        ? "Remote"
                        : [
                            selectedGigToApply.location,
                            selectedGigToApply.workMode === "hybrid"
                              ? "Hybrid"
                              : "On-site",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                    </span>
                  </div>

                  <BuyerPayoutField />

                  <div>
                    <label
                      htmlFor="gig-pitch"
                      className="mb-1.5 block text-sm font-bold text-ink"
                    >
                      Your pitch
                    </label>
                    <textarea
                      id="gig-pitch"
                      required
                      rows={5}
                      value={pitch}
                      onChange={(e) => setPitch(e.target.value)}
                      className="w-full resize-none rounded-xl border border-gray-200 bg-surface p-3 text-sm text-ink focus:border-orange-500 focus:outline-none dark:border-white/10 dark:bg-white/5"
                    />
                    <p className="mt-1.5 text-xs text-gray-400">
                      Minimum 10 characters. The vendor reviews your pitch
                      before assigning.
                    </p>
                  </div>

                  {selectedGigToApply.proposalAsks?.experience?.enabled && (
                    <div>
                      <label
                        htmlFor="gig-experience"
                        className="mb-1.5 block text-sm font-bold text-ink"
                      >
                        Relevant experience
                      </label>
                      <textarea
                        id="gig-experience"
                        required
                        rows={3}
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                        placeholder={
                          selectedGigToApply.proposalAsks?.experience
                            ?.instruction
                        }
                        className="w-full resize-none rounded-xl border border-gray-200 bg-surface p-3 text-sm text-ink placeholder:text-gray-400 focus:border-orange-500 focus:outline-none dark:border-white/10 dark:bg-white/5"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="gig-approach"
                      className="mb-1.5 block text-sm font-bold text-ink"
                    >
                      How you&apos;ll do this job
                    </label>
                    <textarea
                      id="gig-approach"
                      rows={3}
                      value={approach}
                      onChange={(e) => setApproach(e.target.value)}
                      placeholder="How you'll meet the instructions and milestones"
                      className="w-full resize-none rounded-xl border border-gray-200 bg-surface p-3 text-sm text-ink placeholder:text-gray-400 focus:border-orange-500 focus:outline-none dark:border-white/10 dark:bg-white/5"
                    />
                  </div>

                  {selectedGigToApply.proposalAsks?.portfolio?.enabled &&
                    (selectedGigToApply.proposalAsks.portfolio.format ===
                    "image" ? (
                      <div>
                        <label className="mb-1.5 block text-sm font-bold text-ink">
                          Past work photos
                        </label>
                        <p className="mb-2 text-xs text-gray-500">
                          {
                            selectedGigToApply.proposalAsks.portfolio
                              .instruction
                          }
                        </p>
                        <div className="relative">
                          <div
                            className={cn(
                              "flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-surface px-3 py-4 text-sm font-semibold text-ink dark:border-white/15",
                              (uploadingPortfolio ||
                                portfolioImages.length >= maxPortfolioImages) &&
                                "opacity-50",
                            )}
                          >
                            <UploadIcon size={16} />
                            <span>
                              {uploadingPortfolio
                                ? "Uploading…"
                                : "Upload photos"}
                            </span>
                          </div>
                          <input
                            ref={portfolioFileRef}
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={
                              uploadingPortfolio ||
                              portfolioImages.length >= maxPortfolioImages
                            }
                            onClick={() => {
                              ignoreApplyBackdropClose.current = true;
                              window.setTimeout(() => {
                                ignoreApplyBackdropClose.current = false;
                              }, 800);
                            }}
                            onChange={(event) => {
                              // FileList is live: clearing the input empties it.
                              // Copy the File objects first or the upload sees nothing.
                              const files = Array.from(
                                event.target.files ?? [],
                              );
                              event.target.value = "";
                              ignoreApplyBackdropClose.current = true;
                              window.setTimeout(() => {
                                ignoreApplyBackdropClose.current = false;
                              }, 800);
                              void uploadPortfolioPhotos(files);
                            }}
                            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                          />
                        </div>
                        {portfolioUploadError && (
                          <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                            {portfolioUploadError}
                          </p>
                        )}
                        {portfolioImages.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {portfolioImages.map((photo) => (
                              <div key={photo} className="relative">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={optimizedImageUrl(photo)}
                                  alt="Past work"
                                  className="h-16 w-16 rounded-lg object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPortfolioImages((current) =>
                                      current.filter((item) => item !== photo),
                                    )
                                  }
                                  className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] text-white"
                                  aria-label="Remove photo"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        <p
                          className={cn(
                            "mt-1.5 text-xs",
                            portfolioImages.length === maxPortfolioImages
                              ? "text-gray-400"
                              : "text-amber-700 dark:text-amber-400",
                          )}
                        >
                          Add {maxPortfolioImages} photo
                          {maxPortfolioImages === 1 ? "" : "s"}.{" "}
                          {portfolioImages.length} added.
                        </p>
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="gig-portfolio"
                          className="mb-1.5 block text-sm font-bold text-ink"
                        >
                          Past work links
                        </label>
                        <textarea
                          id="gig-portfolio"
                          required
                          rows={2}
                          value={portfolioLinks}
                          onChange={(e) => setPortfolioLinks(e.target.value)}
                          placeholder={
                            selectedGigToApply.proposalAsks?.portfolio
                              ?.instruction
                          }
                          className="w-full resize-none rounded-xl border border-gray-200 bg-surface p-3 text-sm text-ink placeholder:text-gray-400 focus:border-orange-500 focus:outline-none dark:border-white/10 dark:bg-white/5"
                        />
                        <p className="mt-1.5 text-xs text-gray-400">
                          One link per line.
                        </p>
                      </div>
                    ))}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="gig-start"
                        className="mb-1.5 block text-sm font-bold text-ink"
                      >
                        I can start
                      </label>
                      <select
                        id="gig-start"
                        required
                        value={startWhen}
                        onChange={(e) => setStartWhen(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-surface p-2.5 text-sm text-ink focus:border-orange-500 focus:outline-none dark:border-white/10 dark:bg-white/5"
                      >
                        <option value="">Choose</option>
                        <option value="Today">Today</option>
                        <option value="Tomorrow">Tomorrow</option>
                        <option value="Within 3 days">Within 3 days</option>
                        <option value="Next week">Next week</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="gig-duration"
                        className="mb-1.5 block text-sm font-bold text-ink"
                      >
                        Estimated timeframe
                      </label>
                      <select
                        id="gig-duration"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-surface p-2.5 text-sm text-ink focus:border-orange-500 focus:outline-none dark:border-white/10 dark:bg-white/5"
                      >
                        <option value="Within 24 hours">Within 24 hours</option>
                        <option value="2-3 days">2–3 days</option>
                        <option value="4-5 days">4–5 days</option>
                        <option value="1 week">1 week</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="gig-phone"
                        className="mb-1.5 block text-sm font-bold text-ink"
                      >
                        Contact phone number
                      </label>
                      <input
                        id="gig-phone"
                        type="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+234"
                        className="w-full rounded-xl border border-gray-200 bg-surface p-2.5 text-sm text-ink placeholder:text-gray-400 focus:border-orange-500 focus:outline-none dark:border-white/10 dark:bg-white/5"
                      />
                    </div>
                  </div>

                  {selectedGigToApply.workMode !== "remote" && (
                    <label className="flex items-start gap-2.5 text-sm text-ink">
                      <input
                        type="checkbox"
                        checked={canAttend}
                        onChange={(e) => setCanAttend(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded accent-[#FF6B00]"
                      />
                      <span>
                        I can be at{" "}
                        {selectedGigToApply.location || "the gig location"}.
                      </span>
                    </label>
                  )}

                  <div className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3 text-xs leading-relaxed text-gray-600 dark:border-white/10 dark:bg-white/5 dark:text-ink/70">
                    <ShieldIcon
                      size={16}
                      className="mt-0.5 shrink-0 text-[#FF6B00]"
                    />
                    <p>
                      Escrow protection:{" "}
                      <strong className="font-semibold text-ink">
                        {formatNaira(selectedGigToApply.rewardKobo)}
                      </strong>{" "}
                      is locked by Velte and released to you once the vendor
                      approves your submitted proof.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-5 py-4 sm:px-6 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setSelectedGigToApply(null)}
                    className="rounded-xl border border-gray-200 bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-gray-50 cursor-pointer dark:border-white/10 dark:hover:bg-white/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      submittingApply ||
                      uploadingPortfolio ||
                      !payoutAccount.data ||
                      gigNotice === "closed"
                    }
                    className="rounded-xl bg-[#FF6B00] px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50 cursor-pointer"
                  >
                    {submittingApply ? "Submitting…" : "Submit Proposal"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── PROOF SUBMISSION MODAL ── */}
        {selectedGigToSubmit && (
          <div
            role="dialog"
            aria-modal="true"
            className={cn(
              "fixed inset-0 z-50 h-dvh w-dvw flex items-center justify-center p-3 sm:p-5 overflow-y-auto",
              modalScrimClass(),
            )}
            onClick={() => {
              if (ignoreProofBackdropClose.current) return;
              if (!submittingProof) setSelectedGigToSubmit(null);
            }}
          >
            <div
              className="bg-surface w-full max-w-lg rounded-3xl border border-gray-200 dark:border-white/10 shadow-2xl p-6 sm:p-7 flex flex-col max-h-[90dvh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-orange-600 dark:text-orange-400 bg-orange-500/10 px-2.5 py-1 rounded-md">
                    Submit Proof of Work
                  </span>
                  <h2 className="text-lg font-bold text-ink mt-2">
                    {selectedGigToSubmit.title}
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Claiming Escrow Payout:{" "}
                    <strong className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {formatNaira(selectedGigToSubmit.rewardKobo)}
                    </strong>
                  </p>
                  <p className="text-xs text-gray-500 dark:text-ink/60 mt-1">
                    {proofRequirementSentence(selectedGigToSubmit.proofAsks)}
                  </p>
                  {selectedGigToSubmit.proofRejection?.reason && (
                    <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">
                      The last proof was cancelled:{" "}
                      {selectedGigToSubmit.proofRejection.reason}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGigToSubmit(null)}
                  className="p-1 rounded-lg text-gray-400 hover:text-ink hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer"
                  aria-label="Close"
                >
                  <CloseIcon size={18} />
                </button>
              </div>

              <form onSubmit={handleProofSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1.5">
                    Completion Notes &amp; Evidence
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={proofNotes}
                    onChange={(e) => setProofNotes(e.target.value)}
                    placeholder="Detail the steps taken, results verified, or relevant observations for the vendor..."
                    className="w-full p-3 text-xs sm:text-sm rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:border-orange-500 focus:bg-surface focus:outline-none text-ink placeholder:text-gray-400 resize-none"
                  />
                </div>

                {proofPhotosRequired && (
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      Proof photos
                    </label>
                    <div className="relative">
                      <div
                        className={cn(
                          "flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-surface px-3 py-4 text-sm font-semibold text-ink dark:border-white/15",
                          (uploadingProof ||
                            proofPhotos.length >= maxProofPhotos) &&
                            "opacity-50",
                        )}
                      >
                        <UploadIcon size={16} />
                        <span>
                          {uploadingProof ? "Uploading…" : "Upload photos"}
                        </span>
                      </div>
                      <input
                        ref={proofFileRef}
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={
                          uploadingProof || proofPhotos.length >= maxProofPhotos
                        }
                        onClick={() => {
                          ignoreProofBackdropClose.current = true;
                          window.setTimeout(() => {
                            ignoreProofBackdropClose.current = false;
                          }, 800);
                        }}
                        onChange={(event) => {
                          const files = Array.from(event.target.files ?? []);
                          event.target.value = "";
                          ignoreProofBackdropClose.current = true;
                          window.setTimeout(() => {
                            ignoreProofBackdropClose.current = false;
                          }, 800);
                          void uploadProofPhotos(files);
                        }}
                        className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                      />
                    </div>
                    {proofUploadError && (
                      <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                        {proofUploadError}
                      </p>
                    )}
                    {proofPhotos.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {proofPhotos.map((photo) => (
                          <div key={photo} className="relative">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={optimizedImageUrl(photo)}
                              alt="Proof"
                              className="h-16 w-16 rounded-lg object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setProofPhotos((current) =>
                                  current.filter((item) => item !== photo),
                                )
                              }
                              className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] text-white"
                              aria-label="Remove photo"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <p
                      className={cn(
                        "mt-1.5 text-xs",
                        proofPhotos.length === maxProofPhotos
                          ? "text-gray-400"
                          : "text-amber-700 dark:text-amber-400",
                      )}
                    >
                      Add {maxProofPhotos} photo
                      {maxProofPhotos === 1 ? "" : "s"}. {proofPhotos.length}{" "}
                      added.
                    </p>
                  </div>
                )}

                {showProofLink && (
                  <div>
                    <label className="block text-xs font-bold text-ink mb-1.5">
                      {proofLinkRequired
                        ? "Proof link"
                        : "Proof link (optional)"}
                    </label>
                    <input
                      type="url"
                      required={proofLinkRequired}
                      value={proofLink}
                      onChange={(e) => setProofLink(e.target.value)}
                      placeholder="https://photos.app.goo.gl/..."
                      className="w-full p-2.5 text-xs sm:text-sm rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:border-orange-500 focus:bg-surface focus:outline-none text-ink placeholder:text-gray-400"
                    />
                  </div>
                )}

                <div className="p-3 rounded-xl bg-orange-500/5 border border-orange-500/10 text-[11px] text-orange-800 dark:text-orange-300">
                  The vendor reviews this proof. Once they approve it,{" "}
                  {formatNaira(selectedGigToSubmit.rewardKobo)} is transferred
                  to the bank account you saved with your proposal.
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedGigToSubmit(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-gray-500 hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingProof || uploadingProof}
                    className="px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-bold text-xs shadow-md transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {submittingProof
                      ? "Submitting Proof…"
                      : "Send Proof for Verification"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
