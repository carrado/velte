"use client";

import Link from "next/link";

import {
  ArrowRightIcon,
  CheckCircleIcon,
  PackageIcon,
  TargetIcon,
  TruckIcon,
} from "@/components/icons";
import { JobCard } from "@/components/logistics/portal/JobCard";
import { EmptyPanel } from "@/components/logistics/portal/jobUi";
import {
  PageHeader,
  useLogisticsPortal,
} from "@/components/logistics/portal/LogisticsShell";
import { useJobActions } from "@/components/logistics/portal/useJobActions";
import { cn, formatNaira } from "@/lib/utils";
import type { IconComponent } from "@/types/common";

function Stat({
  icon: Icon,
  label,
  value,
  href,
  accent,
}: {
  icon: IconComponent;
  label: string;
  value: string | number;
  href?: string;
  accent?: boolean;
}) {
  const body = (
    <div
      className={cn(
        "h-full rounded-3xl border bg-surface p-4 shadow-xs transition-shadow",
        href && "hover:shadow-md",
        accent
          ? "border-orange-200 dark:border-orange-500/30"
          : "border-gray-200 dark:border-white/10",
      )}
    >
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-xl",
          accent
            ? "bg-[#ff5500] text-white"
            : "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-ink/70",
        )}
      >
        <Icon size={18} />
      </span>
      <p className="mt-3 text-2xl font-black tracking-tight text-ink">
        {value}
      </p>
      <p className="mt-0.5 text-xs font-semibold text-gray-500 dark:text-ink/60">
        {label}
      </p>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function ChecklistItem({
  done,
  href,
  children,
}: {
  done: boolean;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-white/70 dark:hover:bg-white/5"
      >
        <CheckCircleIcon
          size={20}
          weight={done ? "fill" : "regular"}
          className={
            done ? "text-emerald-500" : "text-gray-300 dark:text-white/20"
          }
        />
        <span
          className={cn(
            "flex-1 text-sm font-bold",
            done ? "text-gray-500 line-through dark:text-ink/50" : "text-ink",
          )}
        >
          {children}
        </span>
        {!done && (
          <ArrowRightIcon
            size={15}
            className="text-gray-400 transition-transform group-hover:translate-x-0.5"
          />
        )}
      </Link>
    </li>
  );
}

export function LogisticsOverviewPage() {
  const { firm, overview } = useLogisticsPortal();
  const { accept } = useJobActions();

  const earnings = overview?.earnings;
  const fleetDone = firm.fleet.vehicles > 0 && firm.fleet.types.length > 0;
  const coverageDone = firm.coverageCount > 0;
  const payoutDone = overview?.hasPayoutAccount ?? true;
  const ready = coverageDone && fleetDone && payoutDone;
  const queue = overview?.queue ?? [];

  return (
    <>
      <PageHeader
        title={`Welcome, ${firm.companyName}`}
        description="Your delivery work at a glance: what needs an answer, what's on the road, and what you've earned."
      />

      {/* Earnings hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#ff5500] via-[#ff6a1a] to-[#ff8a3d] p-6 text-white shadow-lg shadow-orange-500/20 sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 right-16 size-40 rounded-full bg-white/10" />
        <p className="text-xs font-bold uppercase tracking-wider opacity-90">
          Paid to your bank
        </p>
        <p className="mt-1.5 text-4xl font-black tracking-tight sm:text-5xl">
          {earnings ? formatNaira(earnings.paidKobo) : "—"}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
          <div className="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">
              Releasing
            </p>
            <p className="mt-0.5 text-lg font-black">
              {earnings ? formatNaira(earnings.pendingKobo) : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">
              In progress
            </p>
            <p className="mt-0.5 text-lg font-black">
              {earnings ? formatNaira(earnings.inProgressKobo) : "—"}
            </p>
          </div>
        </div>
      </section>

      {/* Numbers */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          icon={PackageIcon}
          label="New offers"
          value={overview?.counts.offers ?? 0}
          href="/logistics/jobs"
          accent={(overview?.counts.offers ?? 0) > 0}
        />
        <Stat
          icon={TruckIcon}
          label="In progress"
          value={overview?.counts.active ?? 0}
          href="/logistics/jobs"
        />
        <Stat
          icon={CheckCircleIcon}
          label="Completed"
          value={overview?.counts.completed ?? 0}
        />
        <Stat
          icon={TargetIcon}
          label="Acceptance rate"
          value={
            overview?.acceptanceRate == null
              ? "—"
              : `${overview.acceptanceRate}%`
          }
        />
      </div>

      {!ready && (
        <section className="mt-6 rounded-3xl border border-orange-200/70 dark:border-orange-500/20 bg-gradient-to-b from-orange-50 to-orange-50/30 p-5 dark:from-orange-950/20 dark:to-transparent sm:p-6">
          <h2 className="text-base font-extrabold text-ink">
            Get ready for jobs
          </h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-ink/70">
            Buyers can only book you once you cover their route, and you can
            only be paid once there&apos;s a bank account to send it to.
          </p>
          <ul className="mt-3 space-y-0.5">
            <ChecklistItem done href="/logistics/dashboard">
              Account approved and opened
            </ChecklistItem>
            <ChecklistItem done={coverageDone} href="/logistics/coverage">
              Add the states you cover and your prices
            </ChecklistItem>
            <ChecklistItem done={fleetDone} href="/logistics/coverage">
              Tell us about your fleet
            </ChecklistItem>
            <ChecklistItem done={payoutDone} href="/logistics/payout">
              Add the bank account we pay into
            </ChecklistItem>
          </ul>
        </section>
      )}

      {/* Queue */}
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-ink">
            Needs your attention
          </h2>
          {queue.length > 0 && (
            <Link
              href="/logistics/jobs"
              className="text-xs font-extrabold text-[#ff5500] hover:underline"
            >
              View all jobs →
            </Link>
          )}
        </div>
        {queue.length === 0 ? (
          <EmptyPanel title="You're all caught up">
            {ready
              ? "New delivery offers appear here the moment a buyer books you."
              : "Finish the checklist above and buyers will be able to book you at checkout."}
          </EmptyPanel>
        ) : (
          <div className="space-y-3">
            {queue.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                onAccept={(id) => accept.mutate(id)}
                accepting={accept.isPending && accept.variables === job.id}
              />
            ))}
          </div>
        )}
      </section>

      <p className="pb-4 pt-8 text-center text-xs text-gray-500 dark:text-ink/60">
        Questions about your account?{" "}
        <Link
          href="/contact"
          className="font-bold text-[#ff5500] hover:underline"
        >
          Contact Velte
        </Link>
      </p>
    </>
  );
}
