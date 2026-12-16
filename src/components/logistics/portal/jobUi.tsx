"use client";

import { useEffect, useState } from "react";

import { CheckIcon, PackageIcon, TruckIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { IconComponent } from "@/types/common";
import type {
  JobPayoutStatus,
  JobStatus,
  LogisticsJob,
} from "@/types/logistics";

/* The small, shared vocabulary of the firm's delivery screens: how a status
   looks and reads, the route line, the stepper, the countdown. Kept in one
   place so the board, the detail page and the overview describe a job the same
   way. */

// -- Status -----------------------------------------------------------------

interface StatusMeta {
  label: string;
  /** Pill colours (light + dark). */
  pill: string;
  dot: string;
}

const AMBER =
  "bg-amber-50 text-amber-800 ring-amber-200/70 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20";
const BLUE =
  "bg-sky-50 text-sky-800 ring-sky-200/70 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/20";
const ORANGE =
  "bg-orange-50 text-orange-800 ring-orange-200/70 dark:bg-orange-500/10 dark:text-orange-300 dark:ring-orange-400/20";
const GREEN =
  "bg-emerald-50 text-emerald-800 ring-emerald-200/70 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20";
const GRAY =
  "bg-gray-100 text-gray-700 ring-gray-200 dark:bg-white/5 dark:text-ink/70 dark:ring-white/10";
const RED =
  "bg-red-50 text-red-700 ring-red-200/70 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-400/20";

export const STATUS_META: Record<JobStatus, StatusMeta> = {
  offered: { label: "New offer", pill: AMBER, dot: "bg-amber-500" },
  accepted: { label: "Accepted", pill: BLUE, dot: "bg-sky-500" },
  picked_up: { label: "Picked up", pill: ORANGE, dot: "bg-[#ff5500]" },
  in_transit: { label: "On the way", pill: ORANGE, dot: "bg-[#ff5500]" },
  delivered: { label: "Delivered", pill: GREEN, dot: "bg-emerald-500" },
  completed: { label: "Completed", pill: GREEN, dot: "bg-emerald-500" },
  declined: { label: "Declined", pill: GRAY, dot: "bg-gray-400" },
  expired: { label: "Expired", pill: GRAY, dot: "bg-gray-400" },
  cancelled: { label: "Cancelled", pill: RED, dot: "bg-red-500" },
};

export function JobStatusBadge({
  status,
  className,
}: {
  status: JobStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset",
        meta.pill,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

const PAYOUT_COPY: Record<JobPayoutStatus, { label: string; tone: string }> = {
  pending: {
    label: "Paid out when the buyer confirms delivery",
    tone: "text-gray-600 dark:text-ink/70",
  },
  awaiting_account: {
    label: "Add a payout account to receive this",
    tone: "text-amber-700 dark:text-amber-300",
  },
  releasing: {
    label: "On its way to your bank",
    tone: "text-sky-700 dark:text-sky-300",
  },
  paid: {
    label: "Paid to your bank",
    tone: "text-emerald-700 dark:text-emerald-300",
  },
  failed: {
    label: "Transfer failed — we're retrying",
    tone: "text-red-600 dark:text-red-300",
  },
  withheld: {
    label: "Held while an issue is reviewed",
    tone: "text-red-600 dark:text-red-300",
  },
};

export function payoutCopy(status: JobPayoutStatus) {
  return PAYOUT_COPY[status] ?? PAYOUT_COPY.pending;
}

// -- Time -------------------------------------------------------------------

/** Re-renders on an interval so countdowns stay live. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** "3h 12m", "42m", "less than a minute". Null once it has passed. */
export function timeLeft(iso: string | null, now: number): string | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return null;
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return "less than a minute";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h < 24) return m ? `${h}h ${m}m` : `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24}h`;
}

export function isUrgent(iso: string | null, now: number): boolean {
  if (!iso) return false;
  const ms = new Date(iso).getTime() - now;
  return ms > 0 && ms < 60 * 60_000;
}

const dateFmt = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function formatWhen(iso: string | null): string {
  return iso ? dateFmt.format(new Date(iso)) : "—";
}

// -- Route ------------------------------------------------------------------

export function RouteLine({
  from,
  to,
  distanceKm,
  estimated,
  className,
}: {
  from: string | null;
  to: string | null;
  distanceKm: number | null;
  estimated?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-ink/50">
          Pickup
        </p>
        <p className="truncate text-sm font-extrabold text-ink">
          {from ?? "—"}
        </p>
      </div>

      <div className="flex min-w-[56px] flex-1 flex-col items-center">
        <div className="flex w-full items-center">
          <span className="size-2 shrink-0 rounded-full border-2 border-[#ff5500] bg-surface" />
          <span className="h-px flex-1 border-t-2 border-dashed border-gray-300 dark:border-white/20" />
          <TruckIcon size={16} className="mx-1 shrink-0 text-[#ff5500]" />
          <span className="h-px flex-1 border-t-2 border-dashed border-gray-300 dark:border-white/20" />
          <span className="size-2 shrink-0 rounded-full bg-[#ff5500]" />
        </div>
        {distanceKm != null && (
          <p className="mt-1 text-[10px] font-bold text-gray-500 dark:text-ink/60">
            {estimated ? "≈ " : ""}
            {Math.round(distanceKm)} km
          </p>
        )}
      </div>

      <div className="min-w-0 text-right">
        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-ink/50">
          Drop-off
        </p>
        <p className="truncate text-sm font-extrabold text-ink">{to ?? "—"}</p>
      </div>
    </div>
  );
}

// -- Stepper ----------------------------------------------------------------

const STEPS = [
  { key: "accepted", label: "Accepted" },
  { key: "picked_up", label: "Picked up" },
  { key: "in_transit", label: "On the way" },
  { key: "delivered", label: "Delivered" },
  { key: "paid", label: "Paid" },
] as const;

/** How many of STEPS are done for a job. */
function progressOf(job: LogisticsJob): number {
  if (job.payout.status === "paid") return 5;
  switch (job.status) {
    case "accepted":
      return 1;
    case "picked_up":
      return 2;
    case "in_transit":
      return 3;
    case "delivered":
    case "completed":
      return 4;
    default:
      return 0;
  }
}

export function JobStepper({ job }: { job: LogisticsJob }) {
  const done = progressOf(job);
  return (
    <ol className="grid grid-cols-5 gap-1">
      {STEPS.map((step, i) => {
        const complete = i < done;
        const current = i === done && done < 5;
        return (
          <li key={step.key} className="relative flex flex-col items-center">
            {i > 0 && (
              <span
                className={cn(
                  "absolute right-1/2 top-[13px] h-0.5 w-full",
                  i <= done ? "bg-[#ff5500]" : "bg-gray-200 dark:bg-white/10",
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 flex size-7 items-center justify-center rounded-full text-[11px] font-black transition-colors",
                complete && "bg-[#ff5500] text-white",
                current &&
                  "border-2 border-[#ff5500] bg-surface text-[#ff5500] shadow-[0_0_0_4px_rgba(255,85,0,0.12)]",
                !complete &&
                  !current &&
                  "border-2 border-gray-200 bg-surface text-gray-400 dark:border-white/10",
              )}
            >
              {complete ? <CheckIcon size={14} weight="bold" /> : i + 1}
            </span>
            <span
              className={cn(
                "mt-2 text-center text-[10px] font-bold leading-tight sm:text-xs",
                complete || current
                  ? "text-ink"
                  : "text-gray-400 dark:text-ink/40",
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// -- Misc -------------------------------------------------------------------

export function itemsSummary(items: LogisticsJob["items"]): string {
  if (items.length === 0) return "Parcel";
  const first = items[0];
  const label = `${first.quantity > 1 ? `${first.quantity}× ` : ""}${first.name}`;
  return items.length > 1 ? `${label} +${items.length - 1} more` : label;
}

export function EmptyPanel({
  icon: Icon = PackageIcon,
  title,
  children,
}: {
  icon?: IconComponent;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-gray-300 dark:border-white/15 bg-surface px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-orange-50 text-[#ff5500] dark:bg-orange-500/10">
        <Icon size={28} />
      </span>
      <h3 className="mt-4 text-base font-extrabold text-ink">{title}</h3>
      {children && (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-gray-600 dark:text-ink/70">
          {children}
        </p>
      )}
    </div>
  );
}
