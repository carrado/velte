"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  ClockIcon,
  CopyIcon,
  KeyRoundIcon,
  LockIcon,
  MapPinIcon,
  PackageIcon,
  PhoneIcon,
  TruckIcon,
  UserIcon,
  WalletIcon,
} from "@/components/icons";
import {
  formatWhen,
  isUrgent,
  itemsSummary,
  JobStatusBadge,
  JobStepper,
  payoutCopy,
  RouteLine,
  timeLeft,
  useNow,
} from "@/components/logistics/portal/jobUi";
import { firmKeys } from "@/components/logistics/portal/LogisticsShell";
import { useJobActions } from "@/components/logistics/portal/useJobActions";
import { ApiError } from "@/lib/api-client";
import { cn, formatNaira } from "@/lib/utils";
import { fetchJob } from "@/services/logisticsJobs";
import type { LogisticsJob } from "@/types/logistics";

const DECLINE_REASONS = [
  "Too far for us right now",
  "No rider or vehicle available",
  "Item is too large or heavy",
  "Fee is too low for this route",
  "Other",
] as const;

const EVENT_LABEL: Record<string, string> = {
  offered: "Offer received",
  accepted: "You accepted the job",
  picked_up: "Parcel collected from the vendor",
  in_transit: "Delivery started",
  delivered: "Delivered to the buyer",
  completed: "Job completed",
  declined: "You declined the job",
  expired: "Offer expired without a response",
  cancelled: "Job cancelled",
  reassigned: "Buyer chose another company",
};

function Card({
  title,
  icon: Icon,
  children,
  className,
}: {
  title: string;
  icon?: typeof PackageIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-5 shadow-xs",
        className,
      )}
    >
      <h2 className="flex items-center gap-2 text-sm font-extrabold text-ink">
        {Icon && <Icon size={17} className="text-[#ff5500]" />}
        {title}
      </h2>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

function Locked() {
  return (
    <p className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-ink/60">
      <LockIcon size={13} />
      Revealed once you accept
    </p>
  );
}

function Party({
  label,
  name,
  place,
  address,
  phone,
  locked,
}: {
  label: string;
  name: string | null;
  place: string | null;
  address: string | null;
  phone: string | null;
  locked: boolean;
}) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-ink/50">
        {label}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm font-extrabold text-ink">
        <UserIcon size={15} className="text-gray-400" />
        {name ?? (locked ? "Hidden for now" : "—")}
      </p>
      <p className="mt-1.5 flex items-start gap-1.5 text-sm text-gray-700 dark:text-ink/80">
        <MapPinIcon size={15} className="mt-0.5 shrink-0 text-gray-400" />
        <span>{address ?? place ?? "—"}</span>
      </p>
      <div className="mt-2">
        {locked ? (
          <Locked />
        ) : phone ? (
          <a
            href={`tel:${phone}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 dark:bg-white/5 px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-gray-200 dark:hover:bg-white/10"
          >
            <PhoneIcon size={13} />
            {phone}
          </a>
        ) : null}
      </div>
    </div>
  );
}

// -- Action panels ----------------------------------------------------------

function Banner({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: "info" | "success" | "warn" | "muted";
  icon: typeof PackageIcon;
  title: string;
  children?: React.ReactNode;
}) {
  const tones = {
    info: "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-400/20 dark:bg-sky-500/10 dark:text-sky-200",
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-200",
    warn: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-200",
    muted:
      "border-gray-200 bg-gray-50 text-gray-800 dark:border-white/10 dark:bg-white/5 dark:text-ink/80",
  };
  return (
    <div className={cn("flex gap-3 rounded-3xl border p-5", tones[tone])}>
      <Icon size={22} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-extrabold">{title}</p>
        {children && (
          <div className="mt-1 text-sm leading-relaxed opacity-90">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

function OfferPanel({ job }: { job: LogisticsJob }) {
  const now = useNow(15_000);
  const { accept, decline } = useJobActions();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState<string>(DECLINE_REASONS[0]);
  const left = timeLeft(job.offerExpiresAt, now);
  const urgent = isUrgent(job.offerExpiresAt, now);
  const busy = accept.isPending || decline.isPending;

  return (
    <section className="overflow-hidden rounded-3xl border border-orange-200 dark:border-orange-500/30 bg-surface shadow-xs">
      <div className="bg-gradient-to-br from-[#ff5500] to-[#ff7a2e] px-5 py-4 text-white">
        <p className="text-xs font-bold uppercase tracking-wider opacity-90">
          New delivery offer
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-lg font-black">
          <ClockIcon size={18} />
          {left ? `${left} left to respond` : "This offer is about to expire"}
        </p>
      </div>
      <div className="space-y-4 p-5">
        <p className="text-sm leading-relaxed text-gray-700 dark:text-ink/80">
          Accepting earns you{" "}
          <strong className="text-ink">{formatNaira(job.feeKobo)}</strong> and
          unlocks the pickup and drop-off details. If you don&apos;t respond in
          time, the buyer is asked to pick another company.
          {urgent && (
            <span className="font-bold text-red-600 dark:text-red-300">
              {" "}
              Less than an hour left.
            </span>
          )}
        </p>

        {declining ? (
          <div className="space-y-3 rounded-2xl border border-gray-200 dark:border-white/10 p-4">
            <p className="text-xs font-bold text-ink">Why are you declining?</p>
            <div className="flex flex-wrap gap-2">
              {DECLINE_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                    reason === r
                      ? "border-[#ff5500] bg-orange-50 text-[#ff5500] dark:bg-orange-500/10"
                      : "border-gray-200 text-gray-600 dark:border-white/10 dark:text-ink/70",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => decline.mutate({ id: job.id, reason })}
                className="rounded-xl bg-ink px-4 py-2.5 text-sm font-extrabold text-canvas disabled:opacity-60 cursor-pointer"
              >
                {decline.isPending ? "Declining…" : "Confirm decline"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setDeclining(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 dark:text-ink/70 dark:hover:bg-white/5 cursor-pointer"
              >
                Back
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={busy}
              onClick={() => accept.mutate(job.id)}
              className="flex-1 rounded-xl bg-[#ff5500] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#e64d00] disabled:opacity-60 cursor-pointer"
            >
              {accept.isPending
                ? "Accepting…"
                : `Accept for ${formatNaira(job.feeKobo)}`}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setDeclining(true)}
              className="rounded-xl border border-gray-200 dark:border-white/10 px-5 py-3 text-sm font-bold text-ink hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer"
            >
              Decline
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function PinPanel({ job }: { job: LogisticsJob }) {
  const pin = job.pickupPin ?? "";
  return (
    <section className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-5 shadow-xs">
      <div className="flex items-center gap-2">
        <KeyRoundIcon size={18} className="text-[#ff5500]" />
        <h2 className="text-sm font-extrabold text-ink">Pickup PIN</h2>
        <span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
          Vendor is ready
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-600 dark:text-ink/70">
        Go to the vendor and read them this PIN. They enter it to hand the
        parcel over — it proves it went to you.
      </p>
      <div className="mt-4 flex items-center gap-2">
        <div className="flex flex-1 gap-1.5 sm:gap-2">
          {pin.split("").map((d, i) => (
            <span
              key={i}
              className="flex h-14 flex-1 items-center justify-center rounded-xl bg-gray-900 font-mono text-2xl font-black text-white dark:bg-white/10 sm:h-16 sm:text-3xl"
            >
              {d}
            </span>
          ))}
        </div>
        <button
          type="button"
          aria-label="Copy PIN"
          onClick={() => {
            void navigator.clipboard?.writeText(pin);
            toast.success("PIN copied");
          }}
          className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-gray-200 dark:border-white/10 text-gray-600 hover:bg-gray-50 dark:text-ink/70 dark:hover:bg-white/5 cursor-pointer sm:size-16"
        >
          <CopyIcon size={20} />
        </button>
      </div>
    </section>
  );
}

function StartPanel({ job }: { job: LogisticsJob }) {
  const { start } = useJobActions();
  return (
    <section className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-5 shadow-xs">
      <div className="flex items-center gap-2">
        <CheckCircleIcon size={18} weight="fill" className="text-emerald-500" />
        <h2 className="text-sm font-extrabold text-ink">Parcel collected</h2>
      </div>
      <p className="mt-2 text-sm text-gray-600 dark:text-ink/70">
        The vendor has handed it over. Start the delivery when you leave; the
        buyer is told it&apos;s on the way.
      </p>
      <button
        type="button"
        disabled={start.isPending}
        onClick={() => start.mutate(job.id)}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff5500] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#e64d00] disabled:opacity-60 cursor-pointer sm:w-auto"
      >
        <TruckIcon size={18} />
        {start.isPending ? "Starting…" : "Start delivery"}
      </button>
    </section>
  );
}

function DeliverPanel({ job }: { job: LogisticsJob }) {
  const { deliver } = useJobActions();
  const now = useNow(10_000);
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");

  const lockedFor = timeLeft(job.codeLockedUntil, now);
  const locked = Boolean(lockedFor);
  const wrong =
    deliver.error instanceof ApiError && deliver.error.status === 403;

  return (
    <section className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-5 shadow-xs">
      <div className="flex items-center gap-2">
        <KeyRoundIcon size={18} className="text-[#ff5500]" />
        <h2 className="text-sm font-extrabold text-ink">Confirm delivery</h2>
      </div>
      <p className="mt-2 text-sm text-gray-600 dark:text-ink/70">
        When you reach the buyer, ask for their{" "}
        <strong>6-digit delivery code</strong> (it&apos;s on their orders page)
        and enter it here. Don&apos;t hand the parcel over without it —
        it&apos;s what releases your payment.
      </p>

      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length !== 6 || locked) return;
          deliver.mutate({ id: job.id, code, note: note.trim() || undefined });
        }}
      >
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          disabled={locked}
          onChange={(e) =>
            setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          placeholder="••••••"
          aria-label="Delivery code"
          className={cn(
            "w-full rounded-2xl border bg-surface px-4 py-4 text-center font-mono text-3xl font-black tracking-[0.5em] text-ink outline-none transition-colors placeholder:text-gray-300 focus:ring-2 disabled:opacity-60",
            wrong
              ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
              : "border-gray-200 focus:border-[#ff5500] focus:ring-orange-500/20 dark:border-white/10",
          )}
        />
        {locked ? (
          <p className="flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-300">
            <AlertCircleIcon size={14} />
            Too many wrong attempts. Try again in {lockedFor}.
          </p>
        ) : wrong ? (
          <p className="flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-300">
            <AlertCircleIcon size={14} />
            {deliver.error instanceof Error
              ? deliver.error.message
              : "That code isn't right."}
          </p>
        ) : null}

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 300))}
          rows={2}
          placeholder="Optional note (e.g. left with security, spoke to the buyer)"
          className="w-full resize-none rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-gray-400 outline-none focus:border-[#ff5500] focus:ring-2 focus:ring-orange-500/20"
        />

        <button
          type="submit"
          disabled={code.length !== 6 || locked || deliver.isPending}
          className="w-full rounded-xl bg-[#ff5500] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#e64d00] disabled:opacity-50 cursor-pointer"
        >
          {deliver.isPending ? "Confirming…" : "Confirm delivery"}
        </button>
      </form>
    </section>
  );
}

function ActionPanel({ job }: { job: LogisticsJob }) {
  switch (job.status) {
    case "offered":
      return <OfferPanel job={job} />;
    case "accepted":
      return job.stage.readyForPickup && job.pickupPin ? (
        <PinPanel job={job} />
      ) : (
        <Banner tone="info" icon={ClockIcon} title="Waiting for the vendor">
          You&apos;re booked. The vendor has to confirm the order before you can
          collect — we&apos;ll show your pickup PIN here the moment they do.
        </Banner>
      );
    case "picked_up":
      return <StartPanel job={job} />;
    case "in_transit":
      return <DeliverPanel job={job} />;
    case "delivered":
      return (
        <Banner tone="success" icon={CheckCircleIcon} title="Delivered">
          The buyer has up to 48 hours to confirm they received it. Your fee is
          paid out as soon as they do, or automatically when the window closes.
        </Banner>
      );
    case "completed":
      return (
        <Banner tone="success" icon={CheckCircleIcon} title="Job complete">
          {payoutCopy(job.payout.status).label}.
        </Banner>
      );
    case "declined":
      return (
        <Banner
          tone="muted"
          icon={AlertCircleIcon}
          title="You declined this job"
        >
          {job.declineReason ? `Reason: ${job.declineReason}.` : null}
        </Banner>
      );
    case "expired":
      return (
        <Banner tone="muted" icon={ClockIcon} title="This offer expired">
          It wasn&apos;t answered in time, so it went back to the buyer. Keep an
          eye on the Offers tab — you have 12 hours to respond to new ones.
        </Banner>
      );
    case "cancelled":
      return (
        <Banner
          tone="warn"
          icon={AlertCircleIcon}
          title="This job was cancelled"
        >
          The order was cancelled or the buyer chose another company. Nothing is
          owed and nothing is charged.
        </Banner>
      );
  }
}

// -- Page -------------------------------------------------------------------

export function LogisticsJobDetailPage({ id }: { id: string }) {
  const {
    data: job,
    isPending,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: firmKeys.job(id),
    queryFn: () => fetchJob(id),
    refetchInterval: (q) =>
      q.state.data &&
      ["offered", "accepted", "picked_up", "in_transit"].includes(
        q.state.data.status,
      )
        ? 15_000
        : false,
    retry: (count, err) =>
      !(err instanceof ApiError && err.status === 404) && count < 2,
  });

  const back = (
    <Link
      href="/logistics/jobs"
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-gray-600 hover:text-ink dark:text-ink/70"
    >
      <ArrowLeftIcon size={15} />
      All jobs
    </Link>
  );

  if (isPending) {
    return (
      <>
        {back}
        <div className="space-y-4">
          <div className="h-28 animate-pulse rounded-3xl bg-surface border border-gray-200 dark:border-white/10" />
          <div className="h-40 animate-pulse rounded-3xl bg-surface border border-gray-200 dark:border-white/10" />
        </div>
      </>
    );
  }

  if (isError || !job) {
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <>
        {back}
        <div className="rounded-3xl border border-dashed border-gray-300 dark:border-white/15 bg-surface px-6 py-14 text-center">
          <h2 className="text-base font-extrabold text-ink">
            {missing
              ? "We couldn't find that job"
              : "We couldn't load this job"}
          </h2>
          {!missing && (
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 text-sm font-bold text-[#ff5500] hover:underline cursor-pointer"
            >
              Try again
            </button>
          )}
        </div>
      </>
    );
  }

  const unlocked = !["offered", "declined", "expired"].includes(job.status);
  const terminal = ["declined", "expired", "cancelled"].includes(job.status);
  const payout = payoutCopy(job.payout.status);

  return (
    <>
      {back}

      {/* Header */}
      <div className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono text-xl font-black tracking-wide text-ink sm:text-2xl">
                {job.ref}
              </h1>
              <JobStatusBadge status={job.status} />
            </div>
            <p className="mt-1.5 text-sm text-gray-600 dark:text-ink/70">
              {itemsSummary(job.items)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-black tracking-tight text-ink">
              {formatNaira(job.feeKobo)}
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-ink/50">
              Your fee
            </p>
          </div>
        </div>

        <RouteLine
          className="mt-6"
          from={job.route.fromState}
          to={job.route.toState}
          distanceKm={job.route.distanceKm}
          estimated={job.route.estimated}
        />

        {!terminal && (
          <div className="mt-7 border-t border-gray-100 dark:border-white/10 pt-6">
            <JobStepper job={job} />
          </div>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <ActionPanel job={job} />

        <div className="grid gap-4 md:grid-cols-2">
          <Card title="Pickup" icon={PackageIcon}>
            <Party
              label="Vendor"
              name={job.pickup.vendorName}
              place={
                [job.pickup.area, job.pickup.state]
                  .filter(Boolean)
                  .join(", ") || null
              }
              address={job.pickup.address}
              phone={job.pickup.phone}
              locked={!unlocked && !job.pickup.address}
            />
          </Card>
          <Card title="Drop-off" icon={MapPinIcon}>
            <Party
              label="Buyer"
              name={job.dropoff.name}
              place={job.dropoff.state}
              address={job.dropoff.address}
              phone={job.dropoff.phone}
              locked={!unlocked && !job.dropoff.address}
            />
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card title="What you're carrying" icon={PackageIcon}>
            {job.items.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-ink/60">
                No item list.
              </p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-white/10">
                {job.items.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <span className="min-w-0 truncate font-semibold text-ink">
                      {item.name}
                    </span>
                    <span className="shrink-0 rounded-md bg-gray-100 px-2 py-0.5 text-xs font-black text-gray-700 dark:bg-white/10 dark:text-ink/80">
                      ×{item.quantity}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Your payment" icon={WalletIcon}>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-600 dark:text-ink/70">Delivery fee</dt>
                <dd className="font-black text-ink">
                  {formatNaira(job.feeKobo)}
                </dd>
              </div>
              {job.route.distanceKm != null && (
                <div className="flex justify-between">
                  <dt className="text-gray-600 dark:text-ink/70">Distance</dt>
                  <dd className="font-bold text-ink">
                    {job.route.estimated ? "≈ " : ""}
                    {Math.round(job.route.distanceKm)} km
                  </dd>
                </div>
              )}
            </dl>
            {!terminal && (
              <p
                className={cn(
                  "mt-3.5 border-t border-gray-100 dark:border-white/10 pt-3 text-xs font-semibold",
                  payout.tone,
                )}
              >
                {payout.label}
                {job.payout.paidAt ? ` · ${formatWhen(job.payout.paidAt)}` : ""}
              </p>
            )}
            {job.payout.status === "awaiting_account" && (
              <Link
                href="/logistics/payout"
                className="mt-2 inline-block text-xs font-extrabold text-[#ff5500] hover:underline"
              >
                Add payout account →
              </Link>
            )}
          </Card>
        </div>

        <Card title="Activity" icon={ClockIcon}>
          {job.events.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-ink/60">
              Nothing yet.
            </p>
          ) : (
            <ol className="relative space-y-4 border-l-2 border-gray-100 dark:border-white/10 pl-5">
              {[...job.events].reverse().map((e, i) => (
                <li key={`${e.type}-${e.at}-${i}`} className="relative">
                  <span className="absolute -left-[27px] top-1 size-3 rounded-full border-2 border-[#ff5500] bg-surface" />
                  <p className="text-sm font-bold text-ink">
                    {EVENT_LABEL[e.type] ?? e.type.replace(/_/g, " ")}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-ink/60">
                    {formatWhen(e.at)}
                    {e.note ? ` · ${e.note}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
