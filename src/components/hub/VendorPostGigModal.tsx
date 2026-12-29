"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Camera,
  ClipboardText,
  Lightning,
  MegaphoneSimple,
  Plus,
  ShieldCheck,
  Truck,
  Wrench,
  X,
} from "@/components/icons/material";
import { modalScrimClass } from "@/lib/modalScrim";
import { cn, formatNaira } from "@/lib/utils";
import {
  DEFAULT_PORTFOLIO_IMAGES,
  MAX_PORTFOLIO_IMAGES,
} from "@/lib/gigPortfolio";
import { DEFAULT_PROOF_PHOTOS, MAX_PROOF_PHOTOS } from "@/lib/gigProof";
import type { PostedGig } from "@/types/opportunity";

interface PublishedGig {
  id: string;
  title: string;
  description: string;
  rewardLabel: string;
  location: string;
  workMode: "remote" | "on-site" | "hybrid";
}

interface VendorPostGigModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  onPublished?: (gig: PublishedGig) => void;
  /** When set, the modal edits this gig instead of posting a new one. */
  gig?: PostedGig | null;
}

const GIG_CATEGORIES = [
  {
    id: "audit_kyc",
    name: "KYC & storefront audit",
    icon: ShieldCheck,
  },
  {
    id: "photography_media",
    name: "Photography & media",
    icon: Camera,
  },
  {
    id: "delivery_logistics",
    name: "Delivery & logistics",
    icon: Truck,
  },
  {
    id: "technical_service",
    name: "Technical & installation",
    icon: Wrench,
  },
  {
    id: "marketing_promotion",
    name: "Marketing & promotion",
    icon: MegaphoneSimple,
  },
  {
    id: "custom",
    name: "Custom task",
    icon: ClipboardText,
  },
];

export function VendorPostGigModal({
  open,
  onClose,
  onSuccess,
  onPublished,
  gig = null,
}: VendorPostGigModalProps) {
  const editing = Boolean(gig);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("");
  const [isRemote, setIsRemote] = useState(false);
  const [location, setLocation] = useState("");
  const [rewardType, setRewardType] = useState<"instant" | "milestone">(
    "instant",
  );
  const [budgetNaira, setBudgetNaira] = useState("");
  const [milestones, setMilestones] = useState<
    Array<{ id: string; title: string; amount: string }>
  >([{ id: "1", title: "", amount: "" }]);
  const [deadline, setDeadline] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [askExperience, setAskExperience] = useState(false);
  const [experienceInstruction, setExperienceInstruction] = useState("");
  const [askPortfolio, setAskPortfolio] = useState(false);
  const [portfolioInstruction, setPortfolioInstruction] = useState("");
  const [portfolioFormat, setPortfolioFormat] = useState<"link" | "image">(
    "link",
  );
  const [portfolioMaxImages, setPortfolioMaxImages] = useState(
    DEFAULT_PORTFOLIO_IMAGES,
  );
  const [askProofPhotos, setAskProofPhotos] = useState(false);
  const [proofMaxImages, setProofMaxImages] = useState(DEFAULT_PROOF_PHOTOS);
  const [askProofLink, setAskProofLink] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [quote, setQuote] = useState<{
    rewardKobo: number;
    paystackFeeKobo: number;
    totalKobo: number;
  } | null>(null);

  const runningTotalNaira = milestones.reduce((sum, m) => {
    const num = Number(m.amount.replace(/\D/g, "")) || 0;
    return sum + num;
  }, 0);
  const bountyKobo =
    rewardType === "instant"
      ? (Number(budgetNaira.replace(/\D/g, "")) || 0) * 100
      : runningTotalNaira * 100;

  useEffect(() => {
    if (!open || editing || bountyKobo <= 0) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/hub/gigs/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rewardKobo: bountyKobo }),
        });
        const json = await res.json().catch(() => null);
        if (!cancelled && res.ok && json?.data?.totalKobo) setQuote(json.data);
      } catch {
        if (!cancelled) setQuote(null);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, editing, bountyKobo]);

  useEffect(() => {
    if (!open || !gig) return;
    setTitle(gig.title || "");
    setDescription(gig.description || "");
    setCategory(gig.category || "");
    setIsRemote(gig.workMode === "remote");
    setLocation(gig.workMode === "remote" ? "" : gig.location || "");
    setDeadline(gig.deadline ? String(gig.deadline).slice(0, 10) : "");
    setSkillsText((gig.requiredSkills || []).join(", "));
    setAskExperience(Boolean(gig.proposalAsks?.experience?.enabled));
    setExperienceInstruction(gig.proposalAsks?.experience?.instruction || "");
    setAskPortfolio(Boolean(gig.proposalAsks?.portfolio?.enabled));
    setPortfolioInstruction(gig.proposalAsks?.portfolio?.instruction || "");
    setPortfolioFormat(
      gig.proposalAsks?.portfolio?.format === "image" ? "image" : "link",
    );
    setPortfolioMaxImages(
      gig.proposalAsks?.portfolio?.maxImages || DEFAULT_PORTFOLIO_IMAGES,
    );
    setAskProofPhotos(Boolean(gig.proofAsks?.photos?.enabled));
    setProofMaxImages(gig.proofAsks?.photos?.maxImages || DEFAULT_PROOF_PHOTOS);
    setAskProofLink(Boolean(gig.proofAsks?.link?.enabled));
  }, [open, gig]);

  if (!open) return null;

  const reset = () => {
    setTitle("");
    setDescription("");
    setCategory("");
    setIsRemote(false);
    setLocation("");
    setRewardType("instant");
    setBudgetNaira("");
    setMilestones([{ id: "1", title: "", amount: "" }]);
    setDeadline("");
    setSkillsText("");
    setAskExperience(false);
    setExperienceInstruction("");
    setAskPortfolio(false);
    setPortfolioInstruction("");
    setPortfolioFormat("link");
    setPortfolioMaxImages(DEFAULT_PORTFOLIO_IMAGES);
    setAskProofPhotos(false);
    setProofMaxImages(DEFAULT_PROOF_PHOTOS);
    setAskProofLink(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!category) {
      toast.error("Please choose an assignment category.");
      return;
    }

    if (!title.trim() || title.trim().length < 5) {
      toast.error("Please enter a task title of at least 5 characters.");
      return;
    }

    if (!description.trim() || description.trim().length < 10) {
      toast.error("Please describe what needs to be done in more detail.");
      return;
    }

    let rewardKobo = 0;
    let rewardLabel = editing && gig ? formatNaira(gig.rewardKobo) : "";
    let milestonePayload: Array<{ title: string; amountKobo: number }> = [];

    if (editing) {
      // The bounty was already charged. An edit does not change it.
    } else if (rewardType === "instant") {
      const numericAmount = Number(budgetNaira.replace(/\D/g, ""));
      if (!numericAmount || numericAmount <= 0) {
        toast.error("Please enter a valid payout amount.");
        return;
      }
      rewardKobo = numericAmount * 100;
      rewardLabel = `₦${numericAmount.toLocaleString()}`;
    } else {
      const parsed = milestones.map((milestone) => ({
        title: milestone.title.trim(),
        amountKobo: Number(milestone.amount.replace(/\D/g, "")) * 100,
      }));
      if (
        parsed.length === 0 ||
        parsed.some(
          (milestone) => !milestone.title || milestone.amountKobo <= 0,
        )
      ) {
        toast.error("Each milestone needs a deliverable and an amount.");
        return;
      }
      milestonePayload = parsed;
      rewardKobo = parsed.reduce(
        (sum, milestone) => sum + milestone.amountKobo,
        0,
      );
      rewardLabel = `₦${(rewardKobo / 100).toLocaleString()}`;
    }

    const finalWorkMode = isRemote ? "remote" : "on-site";
    const finalLocation = isRemote ? "Remote" : location.trim() || "Nigeria";

    if (askExperience && experienceInstruction.trim().length < 5) {
      toast.error("Say what relevant experience the buyer should include.");
      return;
    }
    if (askPortfolio && portfolioInstruction.trim().length < 5) {
      toast.error(
        portfolioFormat === "image"
          ? "Say what past-work photos the buyer should upload."
          : "Say what past work the buyer should link to.",
      );
      return;
    }

    const parsedSkills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const proposalAsks = {
      experience: {
        enabled: askExperience,
        instruction: experienceInstruction.trim(),
      },
      portfolio: {
        enabled: askPortfolio,
        instruction: portfolioInstruction.trim(),
        format: portfolioFormat,
        maxImages: portfolioMaxImages,
      },
    };
    const proofAsks = {
      photos: {
        enabled: askProofPhotos,
        maxImages: proofMaxImages,
      },
      link: {
        enabled: askProofLink,
      },
    };

    setSubmitting(true);
    try {
      if (editing && gig) {
        const res = await fetch(`/api/hub/gigs/${gig.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            category,
            workMode: finalWorkMode,
            location: finalLocation,
            deadline: deadline ? new Date(deadline).toISOString() : null,
            requiredSkills: parsedSkills,
            proposalAsks,
            proofAsks,
          }),
        });
        const resData = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(resData?.error || "Couldn't update this gig.");
        }
        toast.success("Gig updated.");
        onSuccess?.();
        onClose();
        return;
      }

      const res = await fetch("/api/hub/gigs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          workMode: finalWorkMode,
          location: finalLocation,
          rewardType,
          rewardKobo,
          milestones: milestonePayload,
          deadline: deadline ? new Date(deadline).toISOString() : null,
          requiredSkills: parsedSkills,
          proposalAsks,
          proofAsks,
        }),
      });

      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(resData?.error || "Failed to publish gig.");
      }

      const authorizationUrl = resData?.data?.authorizationUrl;
      if (authorizationUrl) {
        window.location.href = authorizationUrl;
        return;
      }

      toast.success("Gig published successfully!");
      onPublished?.({
        id: resData?.data?.id || `gig-${Date.now()}`,
        title: title.trim(),
        description: description.trim(),
        rewardLabel,
        location: finalLocation,
        workMode: finalWorkMode,
      });
      reset();
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error publishing gig.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 h-dvh w-dvw flex items-center justify-center p-3 sm:p-5 overflow-y-auto",
        modalScrimClass(),
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-gig-title"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl bg-surface border border-gray-100 dark:border-white/10 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        {/* ── HEADER BANNER ── */}
        <div className="flex items-center justify-between px-6 py-5 bg-[#FFF7ED] dark:bg-orange-950/20 border-b border-orange-100/70 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Lightning size={22} weight="fill" />
            </div>
            <div>
              <h2
                id="post-gig-title"
                className="text-lg sm:text-xl font-bold text-ink leading-tight"
              >
                {editing ? "Edit gig" : "Post a Task or Bounty"}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-ink/60 mt-0.5">
                {editing
                  ? "You can change this until someone applies. The bounty stays as paid."
                  : "Engage verified agents and premium buyers across Nigeria."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-ink hover:bg-gray-100 dark:hover:bg-white/5 transition cursor-pointer"
            aria-label="Close"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* ── SCROLLABLE FORM BODY ── */}
        <form
          id="post-gig-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 sm:space-y-5"
        >
          {/* Assignment Category */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-ink mb-2.5">
              Assignment category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {GIG_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={cn(
                      "p-3 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2",
                      isSelected
                        ? "border-2 border-[#FF6B00] bg-orange-50/70 text-[#FF6B00] shadow-2xs dark:bg-orange-950/30"
                        : "border border-gray-200 dark:border-white/10 bg-transparent text-gray-700 dark:text-ink hover:border-gray-300 dark:hover:border-white/20",
                    )}
                  >
                    <Icon
                      size={20}
                      weight={isSelected ? "fill" : "regular"}
                      className={
                        isSelected
                          ? "text-[#FF6B00]"
                          : "text-gray-500 dark:text-ink/60"
                      }
                    />
                    <div className="text-xs font-bold leading-tight line-clamp-1">
                      {cat.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Task Title */}
          <div>
            <label
              className="block text-xs sm:text-sm font-bold text-ink mb-1.5"
              htmlFor="gig-title"
            >
              Task title
            </label>
            <input
              id="gig-title"
              type="text"
              required
              minLength={5}
              placeholder="e.g. Storefront Address & Stock Verification in Ikeja"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent px-3.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all"
            />
          </div>

          {/* Instructions and what "done" looks like */}
          <div>
            <label
              className="block text-xs sm:text-sm font-bold text-ink mb-1.5"
              htmlFor="gig-description"
            >
              Instructions and what “done” looks like
            </label>
            <textarea
              id="gig-description"
              required
              minLength={10}
              rows={3}
              placeholder="Describe what needs to be done, specific deliverables (e.g. 4 photos of storefront, signed invoice), and inspection steps..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-white/10 bg-transparent px-3.5 py-3 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all resize-y min-h-[92px]"
            />
          </div>

          {/* Task Location (Clean, without work mode pill buttons) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <label
                className="block text-xs sm:text-sm font-bold text-ink"
                htmlFor="gig-location"
              >
                Task location
              </label>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isRemote}
                  onChange={(e) => setIsRemote(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#FF6B00] cursor-pointer"
                />
                <span>Online / Remote task</span>
              </label>
            </div>
            <input
              id="gig-location"
              type="text"
              disabled={isRemote}
              value={isRemote ? "Remote (Online task)" : location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Yaba showroom, Lagos"
              className={cn(
                "w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 px-3.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all",
                isRemote
                  ? "bg-gray-100/70 dark:bg-white/5 text-gray-500 cursor-not-allowed opacity-80"
                  : "bg-transparent",
              )}
            />
          </div>

          {!editing && (
            <div className="rounded-2xl border border-gray-200/90 dark:border-white/10 bg-gray-50/50 dark:bg-white/[0.02] p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <label className="text-xs sm:text-sm font-bold text-ink">
                  How the bounty is paid
                </label>
                <div className="inline-flex items-center rounded-full bg-gray-100 dark:bg-white/10 p-0.5 border border-gray-200/80 dark:border-white/10">
                  {(
                    [
                      ["instant", "One payout"],
                      ["milestone", "Milestones"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRewardType(value)}
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer",
                        rewardType === value
                          ? "bg-[#9A3412] text-white shadow-xs"
                          : "text-gray-600 dark:text-ink/70 hover:text-ink",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {rewardType === "instant" ? (
                <div>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 25,000"
                    value={budgetNaira}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/\D/g, "");
                      setBudgetNaira(
                        clean ? Number(clean).toLocaleString() : "",
                      );
                    }}
                    className="w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 font-mono sm:font-sans"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  {milestones.map((milestone, index) => (
                    <div
                      key={milestone.id}
                      className="grid grid-cols-[1fr_120px_auto] sm:grid-cols-[1fr_140px_auto] gap-2 items-center"
                    >
                      <input
                        type="text"
                        required
                        placeholder={`Deliverable ${index + 1}`}
                        value={milestone.title}
                        onChange={(event) =>
                          setMilestones((current) =>
                            current.map((item) =>
                              item.id === milestone.id
                                ? { ...item, title: event.target.value }
                                : item,
                            ),
                          )
                        }
                        className="h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3 text-xs sm:text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00]"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Amount (₦)"
                        value={milestone.amount}
                        onChange={(event) =>
                          setMilestones((current) =>
                            current.map((item) =>
                              item.id === milestone.id
                                ? { ...item, amount: event.target.value }
                                : item,
                            ),
                          )
                        }
                        className="h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3 text-xs sm:text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] font-mono sm:font-sans"
                      />
                      {milestones.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMilestones((current) =>
                              current.filter(
                                (item) => item.id !== milestone.id,
                              ),
                            )
                          }
                          className="text-xs font-bold text-gray-400 hover:text-red-500 cursor-pointer px-1"
                          aria-label="Remove milestone"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setMilestones((current) => [
                          ...current,
                          { id: String(Date.now()), title: "", amount: "" },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#FF6B00] hover:text-orange-700 cursor-pointer"
                    >
                      <Plus size={14} weight="bold" />
                      <span>Add milestone</span>
                    </button>

                    <span className="text-xs sm:text-sm font-extrabold text-ink font-mono sm:font-sans">
                      Running total: ₦{runningTotalNaira.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-gray-200/90 dark:border-white/10 bg-gray-50/50 dark:bg-white/[0.02] p-4 sm:p-5 space-y-3">
            <p className="text-xs sm:text-sm font-bold text-ink">
              What a proposal must include
            </p>
            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={askExperience}
                onChange={(e) => setAskExperience(e.target.checked)}
                className="h-4 w-4 rounded accent-[#FF6B00]"
              />
              Relevant experience
            </label>
            {askExperience && (
              <textarea
                rows={2}
                value={experienceInstruction}
                onChange={(e) => setExperienceInstruction(e.target.value)}
                placeholder="What experience should they describe, and how should they show it?"
                className="w-full rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00]"
              />
            )}
            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={askPortfolio}
                onChange={(e) => setAskPortfolio(e.target.checked)}
                className="h-4 w-4 rounded accent-[#FF6B00]"
              />
              Past work
            </label>
            {askPortfolio && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["link", "Link to previous work"],
                      ["image", "Photos of previous work"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setPortfolioFormat(value)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-bold cursor-pointer",
                        portfolioFormat === value
                          ? "border-[#FF6B00] bg-orange-50 text-[#FF6B00] dark:bg-orange-950/30"
                          : "border-gray-200 text-gray-600 dark:border-white/10 dark:text-ink/70",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {portfolioFormat === "image" && (
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-ink">
                      Photos each proposal must include
                    </span>
                    <div className="inline-flex items-center rounded-xl border border-gray-200 dark:border-white/10">
                      <button
                        type="button"
                        aria-label="Require fewer photos"
                        disabled={portfolioMaxImages <= 1}
                        onClick={() =>
                          setPortfolioMaxImages((n) => Math.max(1, n - 1))
                        }
                        className="h-8 w-8 text-base font-bold text-ink disabled:opacity-40 cursor-pointer"
                      >
                        −
                      </button>
                      <span
                        className="min-w-8 text-center text-sm font-bold text-ink"
                        aria-live="polite"
                      >
                        {portfolioMaxImages}
                      </span>
                      <button
                        type="button"
                        aria-label="Require more photos"
                        disabled={portfolioMaxImages >= MAX_PORTFOLIO_IMAGES}
                        onClick={() =>
                          setPortfolioMaxImages((n) =>
                            Math.min(MAX_PORTFOLIO_IMAGES, n + 1),
                          )
                        }
                        className="h-8 w-8 text-base font-bold text-ink disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
                <textarea
                  rows={2}
                  value={portfolioInstruction}
                  onChange={(e) => setPortfolioInstruction(e.target.value)}
                  placeholder={
                    portfolioFormat === "image"
                      ? "What should the photos show?"
                      : "What should the links prove?"
                  }
                  className="w-full rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200/90 dark:border-white/10 bg-gray-50/50 dark:bg-white/[0.02] p-4 sm:p-5 space-y-3">
            <div>
              <p className="text-xs sm:text-sm font-bold text-ink">
                How you&apos;ll receive proof of work
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-ink/60">
                A completion note is always included. Tick anything else the
                buyer must send before you can approve the work.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={askProofPhotos}
                onChange={(e) => setAskProofPhotos(e.target.checked)}
                className="h-4 w-4 rounded accent-[#FF6B00]"
              />
              Photos
            </label>
            {askProofPhotos && (
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-ink">
                  Photos the proof must include
                </span>
                <div className="inline-flex items-center rounded-xl border border-gray-200 dark:border-white/10">
                  <button
                    type="button"
                    aria-label="Require fewer proof photos"
                    disabled={proofMaxImages <= 1}
                    onClick={() => setProofMaxImages((n) => Math.max(1, n - 1))}
                    className="h-8 w-8 text-base font-bold text-ink disabled:opacity-40 cursor-pointer"
                  >
                    −
                  </button>
                  <span
                    className="min-w-8 text-center text-sm font-bold text-ink"
                    aria-live="polite"
                  >
                    {proofMaxImages}
                  </span>
                  <button
                    type="button"
                    aria-label="Require more proof photos"
                    disabled={proofMaxImages >= MAX_PROOF_PHOTOS}
                    onClick={() =>
                      setProofMaxImages((n) =>
                        Math.min(MAX_PROOF_PHOTOS, n + 1),
                      )
                    }
                    className="h-8 w-8 text-base font-bold text-ink disabled:opacity-40 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
            <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={askProofLink}
                onChange={(e) => setAskProofLink(e.target.checked)}
                className="h-4 w-4 rounded accent-[#FF6B00]"
              />
              A link
            </label>
          </div>

          {/* Deadline & Skills Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                className="block text-xs sm:text-sm font-bold text-ink mb-1.5"
                htmlFor="gig-deadline"
              >
                Deadline (optional)
              </label>
              <input
                id="gig-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent px-3.5 text-sm text-ink focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all cursor-pointer"
              />
            </div>

            <div>
              <label
                className="block text-xs sm:text-sm font-bold text-ink mb-1.5"
                htmlFor="gig-skills"
              >
                Skills (optional)
              </label>
              <input
                id="gig-skills"
                type="text"
                placeholder="e.g. Product photography, Lightroom"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent px-3.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all"
              />
            </div>
          </div>

          {/* Escrow Guarantee Callout */}
          <div className="rounded-xl border border-gray-200/80 dark:border-white/10 bg-gray-50/80 dark:bg-white/[0.02] p-3 text-xs text-gray-600 dark:text-ink/70 flex items-center gap-2.5">
            <ShieldCheck size={18} className="text-[#FF6B00] shrink-0" />
            <span>
              {editing && gig
                ? `The bounty stays ${formatNaira(gig.rewardKobo)}. It was already set when this gig was posted.`
                : quote
                  ? `You pay ${formatNaira(quote.totalKobo)} now. ${formatNaira(quote.rewardKobo)} is held until you approve the work. ${formatNaira(quote.paystackFeeKobo)} is Paystack's fee.`
                  : "The bounty is held until you approve the buyer's proof, then transferred to their bank account."}
            </span>
          </div>
        </form>

        {/* ── FOOTER ACTIONS ── */}
        <div className="border-t border-gray-100 dark:border-white/10 px-6 py-4 flex items-center justify-end gap-3 shrink-0 bg-surface">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="h-10 sm:h-11 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent hover:bg-gray-100 dark:hover:bg-white/5 px-5 text-xs sm:text-sm font-semibold text-gray-700 dark:text-ink transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="post-gig-form"
            disabled={submitting}
            className="h-10 sm:h-11 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-bold px-5 text-xs sm:text-sm shadow-xs transition active:scale-95 cursor-pointer flex items-center gap-2 disabled:opacity-50"
          >
            {!editing && <Lightning size={16} weight="fill" />}
            <span>
              {editing
                ? submitting
                  ? "Saving…"
                  : "Save changes"
                : submitting
                  ? "Opening payment…"
                  : quote
                    ? `Pay ${formatNaira(quote.totalKobo)}`
                    : "Publish gig"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
