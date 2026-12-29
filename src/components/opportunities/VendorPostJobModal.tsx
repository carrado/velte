"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Briefcase, CaretDown, X } from "@/components/icons/material";
import { modalScrimClass } from "@/lib/modalScrim";
import { cn } from "@/lib/utils";
import { createJob } from "@/services/opportunities";
import type { GigWorkMode, JobEmploymentType } from "@/types/opportunity";

interface VendorPostJobModalProps {
  open: boolean;
  onClose: () => void;
  onPosted: () => void;
  defaultEmail?: string;
}

const EMPLOYMENT: { id: JobEmploymentType; name: string }[] = [
  { id: "full_time", name: "Full-time" },
  { id: "part_time", name: "Part-time" },
  { id: "contract", name: "Contract" },
  { id: "internship", name: "Internship" },
];

const WORK_MODES: { id: GigWorkMode; name: string }[] = [
  { id: "on-site", name: "On-site" },
  { id: "remote", name: "Remote" },
  { id: "hybrid", name: "Hybrid" },
];

export function VendorPostJobModal({
  open,
  onClose,
  onPosted,
}: VendorPostJobModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [employmentType, setEmploymentType] =
    useState<JobEmploymentType>("full_time");
  const [workMode, setWorkMode] = useState<GigWorkMode>("on-site");
  const [location, setLocation] = useState("");
  const [negotiable, setNegotiable] = useState(false);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [salaryPeriod, setSalaryPeriod] = useState<"month" | "year">("month");
  const [email, setEmail] = useState("");
  const [deadline, setDeadline] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const reset = () => {
    setTitle("");
    setDescription("");
    setEmploymentType("full_time");
    setWorkMode("on-site");
    setLocation("");
    setNegotiable(false);
    setSalaryMin("");
    setSalaryMax("");
    setSalaryPeriod("month");
    setEmail("");
    setDeadline("");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const minNaira = Number(salaryMin.replace(/,/g, ""));
    const maxRaw = salaryMax.replace(/,/g, "").trim();
    const maxNaira = maxRaw ? Number(maxRaw) : null;

    if (!negotiable && !(minNaira > 0)) {
      toast.error("Add a salary, or mark pay as negotiable.");
      return;
    }

    setSubmitting(true);
    try {
      await createJob({
        title: title.trim(),
        description: description.trim(),
        employmentType,
        workMode,
        location:
          workMode === "remote" ? "Remote" : location.trim() || "Nigeria",
        salaryNegotiable: negotiable,
        salaryMinKobo: negotiable ? null : Math.round(minNaira * 100),
        salaryMaxKobo:
          negotiable || maxNaira == null ? null : Math.round(maxNaira * 100),
        salaryPeriod,
        applicationEmail: email.trim(),
        deadline: deadline ? new Date(deadline).toISOString() : null,
      });
      toast.success("Job posted. Applications go to the email on the listing.");
      reset();
      onPosted();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not post this job.",
      );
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
      aria-labelledby="post-job-title"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl bg-surface border border-gray-100 dark:border-white/10 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        {/* ── HEADER BANNER ── */}
        <div className="flex items-center justify-between px-6 py-5 bg-gradient-to-r from-orange-50/80 via-amber-50/30 to-transparent dark:from-orange-950/25 dark:via-transparent border-b border-gray-100 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Briefcase size={22} weight="bold" />
            </div>
            <div>
              <h2
                id="post-job-title"
                className="text-lg sm:text-xl font-bold text-ink leading-tight"
              >
                Post a job
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-ink/60 mt-0.5">
                A role in the business. Applicants email a CV.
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
          id="post-job-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 sm:space-y-5"
        >
          {/* Employment Type */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-ink mb-2">
              Employment
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {EMPLOYMENT.map((option) => {
                const isSelected = employmentType === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setEmploymentType(option.id)}
                    className={cn(
                      "py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer text-center",
                      isSelected
                        ? "border-2 border-[#FF6B00] bg-orange-50/70 text-[#FF6B00] shadow-2xs dark:bg-orange-950/30"
                        : "border border-gray-200 dark:border-white/10 bg-transparent text-gray-700 dark:text-ink hover:border-gray-300 dark:hover:border-white/20",
                    )}
                  >
                    {option.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Job Title */}
          <div>
            <label
              className="block text-xs sm:text-sm font-bold text-ink mb-1.5"
              htmlFor="job-title"
            >
              Job title
            </label>
            <input
              id="job-title"
              required
              minLength={5}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Store Operations Lead"
              className="w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent px-3.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all"
            />
          </div>

          {/* The Role */}
          <div>
            <label
              className="block text-xs sm:text-sm font-bold text-ink mb-1.5"
              htmlFor="job-description"
            >
              The role
            </label>
            <textarea
              id="job-description"
              required
              minLength={20}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Manage daily walk-in orders, coordinate dispatch handoffs, and run weekly stock reconciliation across 350+ sneaker SKUs. Monday–Saturday, 9 AM – 6 PM."
              className="w-full rounded-xl border border-gray-200 dark:border-white/10 bg-transparent px-3.5 py-3 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all resize-y min-h-[88px]"
            />
          </div>

          {/* Where They Work & Location Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-bold text-ink mb-2">
                Where they work
              </label>
              <div className="grid grid-cols-3 gap-2">
                {WORK_MODES.map((option) => {
                  const isSelected = workMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setWorkMode(option.id)}
                      className={cn(
                        "py-2 px-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer text-center",
                        isSelected
                          ? "border-2 border-[#FF6B00] bg-orange-50/70 text-[#FF6B00] shadow-2xs dark:bg-orange-950/30"
                          : "border border-gray-200 dark:border-white/10 bg-transparent text-gray-700 dark:text-ink hover:border-gray-300 dark:hover:border-white/20",
                      )}
                    >
                      {option.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                className="block text-xs sm:text-sm font-bold text-ink mb-2"
                htmlFor="job-location"
              >
                Location
              </label>
              <input
                id="job-location"
                disabled={workMode === "remote"}
                value={
                  workMode === "remote" ? "Remote (Any location)" : location
                }
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Lekki Phase 1, Lagos"
                className={cn(
                  "w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 px-3.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all",
                  workMode === "remote"
                    ? "bg-gray-100/70 dark:bg-white/5 text-gray-500 cursor-not-allowed opacity-80"
                    : "bg-transparent",
                )}
              />
            </div>
          </div>

          {/* Pay (₦) Box */}
          <div className="rounded-2xl border border-gray-200/90 dark:border-white/10 bg-gray-50/50 dark:bg-white/[0.02] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <label
                className="text-xs sm:text-sm font-bold text-ink"
                htmlFor="job-salary-min"
              >
                Pay (₦)
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={(event) => setNegotiable(event.target.checked)}
                  className="h-4 w-4 rounded-md accent-[#FF6B00] cursor-pointer"
                />
                <span>Negotiable</span>
              </label>
            </div>

            {!negotiable && (
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_130px] gap-2.5">
                <div>
                  <label
                    className="block text-[11px] font-medium text-gray-500 dark:text-ink/60 mb-1"
                    htmlFor="job-salary-min"
                  >
                    From (₦)
                  </label>
                  <input
                    id="job-salary-min"
                    inputMode="numeric"
                    required={!negotiable}
                    value={salaryMin}
                    onChange={(event) => setSalaryMin(event.target.value)}
                    placeholder="180000"
                    className="w-full h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10"
                  />
                </div>

                <div>
                  <label
                    className="block text-[11px] font-medium text-gray-500 dark:text-ink/60 mb-1"
                    htmlFor="job-salary-max"
                  >
                    To (optional)
                  </label>
                  <input
                    id="job-salary-max"
                    inputMode="numeric"
                    value={salaryMax}
                    onChange={(event) => setSalaryMax(event.target.value)}
                    placeholder="240000"
                    className="w-full h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10"
                  />
                </div>

                <div>
                  <label
                    className="block text-[11px] font-medium text-gray-500 dark:text-ink/60 mb-1"
                    htmlFor="job-salary-period"
                  >
                    Period
                  </label>
                  <div className="relative">
                    <select
                      id="job-salary-period"
                      value={salaryPeriod}
                      onChange={(event) =>
                        setSalaryPeriod(event.target.value as "month" | "year")
                      }
                      className="w-full h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3 pr-8 text-sm text-ink focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 appearance-none cursor-pointer"
                    >
                      <option value="month">Per month</option>
                      <option value="year">Per year</option>
                    </select>
                    <CaretDown
                      size={14}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Email Applications & Closing Date Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                className="block text-xs sm:text-sm font-bold text-ink mb-1.5"
                htmlFor="job-email"
              >
                Email applications go to
              </label>
              <input
                id="job-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="owner@adebayosneakers.ng"
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent px-3.5 text-sm text-ink placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all"
              />
            </div>

            <div>
              <label
                className="block text-xs sm:text-sm font-bold text-ink mb-1.5"
                htmlFor="job-deadline"
              >
                Closing date (optional)
              </label>
              <input
                id="job-deadline"
                type="date"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
                className="w-full h-11 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent px-3.5 text-sm text-ink focus:outline-none focus:border-[#FF6B00] focus:ring-2 focus:ring-orange-500/10 transition-all cursor-pointer"
              />
            </div>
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
            form="post-job-form"
            disabled={submitting}
            className="h-10 sm:h-11 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-bold px-5 text-xs sm:text-sm shadow-xs transition active:scale-95 cursor-pointer flex items-center gap-2 disabled:opacity-50"
          >
            <Briefcase size={16} weight="bold" />
            <span>{submitting ? "Posting…" : "Post job"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
