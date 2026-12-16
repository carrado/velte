"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  LayoutGridIcon,
  LogOutIcon,
  MapPinIcon,
  PackageIcon,
  WalletIcon,
} from "@/components/icons";
import { StandaloneNotice } from "@/components/logistics/StandaloneNotice";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  fetchLogisticsFirm,
  logoutLogisticsFirm,
} from "@/services/logisticsAccount";
import { fetchOverview } from "@/services/logisticsJobs";
import type { IconComponent } from "@/types/common";
import type {
  LogisticsFirmProfile,
  LogisticsOverview,
} from "@/types/logistics";

/* The signed-in firm's workspace: the session gate, the navigation and the two
   queries every screen leans on (who the firm is, and the numbers that drive
   the nav badges). Its own session on its own cookie — nothing here reads the
   vendor or buyer stores, and a missing or expired firm session sends the
   visitor to /logistics/login rather than /auth/login. */

export const firmKeys = {
  firm: ["logistics", "firm"] as const,
  overview: ["logistics", "overview"] as const,
  jobs: ["logistics", "jobs"] as const,
  job: (id: string) => ["logistics", "job", id] as const,
  coverage: ["logistics", "coverage"] as const,
  payout: ["logistics", "payout"] as const,
};

interface PortalContext {
  firm: LogisticsFirmProfile;
  overview: LogisticsOverview | undefined;
}

const Ctx = createContext<PortalContext | null>(null);

export function useLogisticsPortal(): PortalContext {
  const value = useContext(Ctx);
  if (!value)
    throw new Error("useLogisticsPortal must be used inside LogisticsShell");
  return value;
}

const NAV: {
  href: string;
  label: string;
  icon: IconComponent;
  match: (path: string) => boolean;
}[] = [
  {
    href: "/logistics/dashboard",
    label: "Overview",
    icon: LayoutGridIcon,
    match: (p) => p.startsWith("/logistics/dashboard"),
  },
  {
    href: "/logistics/jobs",
    label: "Jobs",
    icon: PackageIcon,
    match: (p) => p.startsWith("/logistics/jobs"),
  },
  {
    href: "/logistics/coverage",
    label: "Coverage",
    icon: MapPinIcon,
    match: (p) => p.startsWith("/logistics/coverage"),
  },
  {
    href: "/logistics/payout",
    label: "Payouts",
    icon: WalletIcon,
    match: (p) => p.startsWith("/logistics/payout"),
  },
];

const isAuthError = (err: unknown) =>
  err instanceof ApiError && (err.status === 401 || err.status === 423);

export function LogisticsShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  const firmQuery = useQuery({
    queryKey: firmKeys.firm,
    queryFn: fetchLogisticsFirm,
    retry: (count, err) => !isAuthError(err) && count < 2,
    staleTime: 60_000,
  });

  // Polled: this is how a new offer reaches a firm that has the page open.
  const overviewQuery = useQuery({
    queryKey: firmKeys.overview,
    queryFn: fetchOverview,
    enabled: firmQuery.isSuccess,
    refetchInterval: 30_000,
    retry: (count, err) => !isAuthError(err) && count < 2,
  });

  const authError = [firmQuery.error, overviewQuery.error].find(
    (e) => e instanceof ApiError && e.status === 401,
  );
  useEffect(() => {
    if (authError) router.replace("/logistics/login");
  }, [authError, router]);

  const value = useMemo(
    () =>
      firmQuery.data
        ? { firm: firmQuery.data, overview: overviewQuery.data }
        : null,
    [firmQuery.data, overviewQuery.data],
  );

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logoutLogisticsFirm();
    } catch {
      toast.error("Couldn't sign you out. Please try again.");
      setSigningOut(false);
      return;
    }
    queryClient.removeQueries({ queryKey: ["logistics"] });
    router.replace("/logistics/login");
  }

  if (firmQuery.isPending) {
    return <StandaloneNotice title="Loading your workspace…" />;
  }
  const blocked = [firmQuery.error, overviewQuery.error].find(
    (e) => e instanceof ApiError && e.status === 423,
  ) as ApiError | undefined;
  if (blocked) {
    return (
      <StandaloneNotice title="This account is deactivated" tone="warning">
        {blocked.message}
      </StandaloneNotice>
    );
  }
  if (authError) return <StandaloneNotice title="Redirecting to sign in…" />;
  if (firmQuery.isError || !value) {
    return (
      <StandaloneNotice title="We couldn't load your workspace">
        Please check your connection and{" "}
        <button
          type="button"
          onClick={() => void firmQuery.refetch()}
          className="font-bold text-[#ff5500] hover:underline cursor-pointer"
        >
          try again
        </button>
        .
      </StandaloneNotice>
    );
  }

  const offers = value.overview?.counts.offers ?? 0;
  const badge = (href: string) => (href === "/logistics/jobs" ? offers : 0);

  return (
    <Ctx.Provider value={value}>
      <div className="min-h-dvh w-full bg-gray-50/60 dark:bg-canvas text-ink">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-gray-200 dark:border-white/10 bg-surface lg:flex">
          <div className="flex items-center gap-3 px-5 pb-4 pt-5">
            <img
              src="/velte_v.png"
              alt="Velte"
              className="h-8 w-auto select-none"
            />
            <span className="rounded-md bg-orange-50 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#ff5500] dark:bg-orange-500/10">
              Logistics
            </span>
          </div>

          <nav className="flex-1 space-y-1 px-3 py-2">
            {NAV.map((item) => {
              const active = item.match(pathname);
              const count = badge(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors",
                    active
                      ? "bg-orange-50 text-[#ff5500] dark:bg-orange-500/10"
                      : "text-gray-600 hover:bg-gray-100 hover:text-ink dark:text-ink/70 dark:hover:bg-white/5",
                  )}
                >
                  <item.icon size={20} weight={active ? "fill" : "duotone"} />
                  <span className="flex-1">{item.label}</span>
                  {count > 0 && (
                    <span className="min-w-5 rounded-full bg-[#ff5500] px-1.5 py-0.5 text-center text-[10px] font-black text-white">
                      {count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-gray-200 dark:border-white/10 p-3">
            <div className="flex items-center gap-3 rounded-xl px-2 py-2">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#ff5500] text-sm font-black text-white">
                {value.firm.companyName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-ink">
                  {value.firm.companyName}
                </p>
                <p className="truncate text-[11px] text-gray-500 dark:text-ink/60">
                  {value.firm.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 dark:text-ink/70 dark:hover:bg-white/5 disabled:opacity-60 cursor-pointer"
            >
              <LogOutIcon size={16} />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </aside>

        {/* Mobile header */}
        <header className="sticky top-0 z-30 border-b border-gray-200 dark:border-white/10 bg-surface/95 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/velte_v.png"
                alt="Velte"
                className="h-7 w-auto select-none"
              />
              <p className="truncate text-sm font-extrabold text-ink">
                {value.firm.companyName}
              </p>
            </div>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              aria-label="Sign out"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 dark:border-white/10 text-gray-600 dark:text-ink/70 disabled:opacity-60 cursor-pointer"
            >
              <LogOutIcon size={16} />
            </button>
          </div>
        </header>

        <main className="px-4 pb-28 pt-5 sm:px-6 lg:ml-64 lg:px-10 lg:pb-12 lg:pt-9">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>

        {/* Mobile tab bar */}
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 dark:border-white/10 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          <ul className="grid grid-cols-4">
            {NAV.map((item) => {
              const active = item.match(pathname);
              const count = badge(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-bold",
                      active
                        ? "text-[#ff5500]"
                        : "text-gray-500 dark:text-ink/60",
                    )}
                  >
                    <span className="relative">
                      <item.icon
                        size={22}
                        weight={active ? "fill" : "duotone"}
                      />
                      {count > 0 && (
                        <span className="absolute -right-2 -top-1.5 min-w-4 rounded-full bg-[#ff5500] px-1 text-center text-[9px] font-black leading-4 text-white">
                          {count}
                        </span>
                      )}
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </Ctx.Provider>
  );
}

/** The heading block every portal page opens with. */
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-xl text-sm text-gray-600 dark:text-ink/70">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
