"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Avatar } from "@/components/Avatar";
import {
  CheckIcon,
  ClockIcon,
  CopyIcon,
  GiftIcon,
  PartyPopperIcon,
  Share2Icon,
  SparklesIcon,
  UserPlusIcon,
  UsersIcon,
} from "@/components/icons/hero";
import { getInitial } from "@/lib/initials";
import { REFERRAL_CREDITS, REFERRAL_MAX_PER_BUYER } from "@/lib/credits";
import { queryKeys } from "@/lib/query-keys";
import { fetchMyBuyerReferrals } from "@/services/referrals";
import { useBuyerStore } from "@/store/buyerStore";
import type { BuyerReferralListItem } from "@/types/referral";

function shareLink(code: string): string {
  if (typeof window === "undefined") return `/chat?ref=${code}`;
  return `${window.location.origin}/chat?ref=${code}`;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: BuyerReferralListItem["status"] }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-green-50 dark:bg-green-500/10 px-2.5 py-1 text-[11px] font-semibold text-green-700 dark:text-green-400">
      <CheckIcon size={11} />
      {status === "credited" ? "Credited" : status}
    </span>
  );
}

const HOW_IT_WORKS = [
  {
    icon: Share2Icon,
    title: "Share your link",
    body: "Send it on WhatsApp, Instagram, or anywhere friends shop — the code rides in the URL.",
  },
  {
    icon: UserPlusIcon,
    title: "They sign up with Google",
    body: "When a friend creates a Velte buyer account through your link, both of you are covered.",
  },
  {
    icon: PartyPopperIcon,
    title: `You earn ${REFERRAL_CREDITS} credits`,
    body: `Credits land in your balance right away — up to ${REFERRAL_MAX_PER_BUYER} friends.`,
  },
];

export function BuyerReferralPage() {
  const buyer = useBuyerStore((s) => s.buyer);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.referrals.buyerMine,
    queryFn: fetchMyBuyerReferrals,
    enabled: Boolean(buyer),
    staleTime: 30_000,
  });

  const code = data?.code ?? "";
  const link = shareLink(code);
  const stats = data?.stats;
  const referrals = data?.referrals ?? [];
  const perReferral = data?.creditsPerReferral ?? REFERRAL_CREDITS;
  const maxReferrals = data?.maxReferrals ?? REFERRAL_MAX_PER_BUYER;

  function copy(text: string, which: "code" | "link") {
    void navigator.clipboard.writeText(text);
    toast.success(which === "code" ? "Code copied" : "Link copied");
    if (which === "code") {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  }

  async function share() {
    const shareData = {
      title: "Join me on Velte",
      text: `Find what you need from real shops near you. Sign up with my link and we both get credits.`,
      url: link,
    };
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        /* cancelled */
      }
      return;
    }
    copy(link, "link");
  }

  if (!buyer) {
    return (
      <div className="h-full overflow-y-auto">
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <GiftIcon size={40} className="mx-auto text-orange-500" />
          <h1 className="mt-4 text-lg font-bold text-ink">
            Sign in to see your referrals
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Share Velte with friends and earn credits when they join.
          </p>
        </div>
      </div>
    );
  }

  const kpis = [
    {
      key: "total",
      label: "Friends referred",
      value: isLoading ? "—" : String(stats?.totalReferred ?? 0),
      icon: UsersIcon,
      iconClass: "bg-orange-50 text-orange-500 dark:bg-orange-500/10",
    },
    {
      key: "remaining",
      label: "Slots left",
      value: isLoading ? "—" : String(stats?.remaining ?? maxReferrals),
      icon: ClockIcon,
      iconClass: "bg-amber-50 text-amber-600 dark:bg-amber-500/10",
    },
    {
      key: "earned",
      label: "Credits earned",
      value: isLoading ? "—" : String(stats?.totalEarnedCredits ?? 0),
      icon: SparklesIcon,
      iconClass: "bg-green-50 text-green-600 dark:bg-green-500/10",
    },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-6 flex flex-col gap-5 pb-20 md:pb-8">
        {/* Hero */}
        <div className="relative overflow-hidden rounded-2xl bg-surface border border-gray-100 dark:border-white/10 shadow-xs p-5 sm:p-7">
          <div className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 bg-orange-100/70 dark:bg-orange-500/10 rounded-full blur-3xl" />

          <div className="relative">
            <div className="flex items-center gap-2 text-gray-500 dark:text-ink/60 mb-4">
              <div className="w-8 h-8 bg-orange-50 dark:bg-orange-500/10 rounded-lg flex items-center justify-center">
                <GiftIcon size={15} className="text-orange-500" />
              </div>
              <span className="text-sm">
                Refer a friend, earn {perReferral} credits
              </span>
            </div>

            <p className="text-sm text-gray-500 dark:text-ink/70 max-w-lg mb-5 leading-relaxed">
              Every friend who signs up with your link earns you {perReferral}{" "}
              Velte credits — instantly. Cap of {maxReferrals} referrals per
              account.
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1 flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-orange-200 dark:border-orange-500/30 bg-orange-50/50 dark:bg-orange-500/5 px-5 py-3.5">
                <span className="text-2xl sm:text-3xl font-black tracking-[0.2em] text-ink">
                  {isLoading ? "······" : code}
                </span>
                <button
                  type="button"
                  onClick={() => copy(code, "code")}
                  disabled={isLoading || !code}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-2 bg-surface border border-orange-200 dark:border-orange-500/30 rounded-lg text-xs font-semibold text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-500/10 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {copiedCode ? (
                    <CheckIcon size={13} />
                  ) : (
                    <CopyIcon size={13} />
                  )}
                  {copiedCode ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 mt-3">
              <div className="flex-1 flex items-center gap-2 rounded-lg border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 px-3.5 py-2.5 min-w-0">
                <span className="text-xs text-gray-500 dark:text-ink/60 truncate">
                  {isLoading ? "Loading your link…" : link}
                </span>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copy(link, "link")}
                  disabled={isLoading || !code}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium border border-gray-200 dark:border-white/10 rounded-lg text-gray-600 dark:text-ink/80 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50"
                >
                  {copiedLink ? (
                    <CheckIcon size={13} />
                  ) : (
                    <CopyIcon size={13} />
                  )}
                  Copy link
                </button>
                <button
                  type="button"
                  onClick={share}
                  disabled={isLoading || !code}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Share2Icon size={13} />
                  Share
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {kpis.map(({ key, label, value, icon: Icon, iconClass }) => (
            <div
              key={key}
              className="bg-surface rounded-2xl border border-gray-100 dark:border-white/10 shadow-xs p-4 sm:p-5"
            >
              <div className="flex items-center gap-2 mb-3">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconClass}`}
                >
                  <Icon size={15} />
                </div>
                <span className="text-xs text-gray-400">{label}</span>
              </div>
              <p className="text-xl font-bold text-ink">{value}</p>
            </div>
          ))}
        </div>

        {/* How it works */}
        <div className="bg-surface rounded-2xl border border-gray-100 dark:border-white/10 shadow-xs p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink mb-5">
            How it works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {HOW_IT_WORKS.map((step, i) => (
              <div key={step.title} className="flex gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center relative">
                  <step.icon size={16} className="text-orange-500" />
                  <span className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{step.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent */}
        <div className="bg-surface rounded-2xl border border-gray-100 dark:border-white/10 shadow-xs p-5 sm:p-6">
          <h2 className="text-base font-semibold text-ink mb-1">
            Recent referrals
          </h2>
          <p className="text-sm text-gray-400 mb-5">
            Friends who signed up with your link
          </p>

          {isLoading ? (
            <div className="h-40 rounded-xl bg-gray-50 dark:bg-white/5 animate-pulse" />
          ) : referrals.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center text-center gap-2">
              <div className="w-10 h-10 bg-orange-50 dark:bg-orange-500/10 rounded-full flex items-center justify-center">
                <UserPlusIcon size={17} className="text-orange-500" />
              </div>
              <p className="text-sm font-semibold text-gray-700 dark:text-ink">
                No referrals yet
              </p>
              <p className="text-sm text-gray-400 max-w-xs">
                Share your link above — every friend who joins with Google earns
                you {perReferral} credits.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-white/5">
              {referrals.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={r.avatar}
                      alt=""
                      label={getInitial(r.refereeName)}
                      className="h-9 w-9 text-sm"
                      loading="lazy"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">
                        {r.refereeName}
                      </p>
                      <p className="text-xs text-gray-400">
                        {fmtDate(r.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                      +{r.bonusCredits} credits
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
