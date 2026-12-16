"use client";

import { useState } from "react";
import Link from "next/link";

import { CreditsDonut } from "@/components/credits/CreditsDonut";
import { ReferralCard } from "@/components/credits/ReferralCard";
import { VENDOR_CATALOG_GRANTS } from "@/lib/credits";
import type { AllowanceSummary } from "@/lib/entitlements";
import {
  creditsForAmount,
  MIN_TOPUP_NGN,
  MAX_TOPUP_NGN,
} from "@/lib/creditPacks";
import { cn } from "@/lib/utils";

// What credits are and what they buy (2026-08-31).
//
// Replaces the plans page's body. The pricing table it succeeds had three
// columns of tiers to compare; this has none, because there is nothing to
// choose BETWEEN any more — one balance, top up when you need it. Shopping is
// need-driven, and a subscription charged most of its users in months they
// never opened the app.
//
// The per-action price list that sat here until 2026-09-01 is gone too, and
// for the same reason the tier columns went: it answered a question nobody
// opens this panel to ask. What they came for is how much they have left, so
// the meter (CreditsDonut) leads instead. Costs still surface where they are
// actually decided — a refusal names the price of the thing being refused.
//
// The four-pack grid that replaced those tiers is gone the same way
// (2026-09-28): a free amount input at one flat rate, mirroring the vendor
// wallet's own TopUpModal, because with no bonus curve there was nothing left
// for four cards to say that one formula does not. See creditPacks.ts.
//
// Container-agnostic, exactly as PlansContent was: it takes what it renders as
// props and draws a plain column, so the modal supplies the frame and this
// file never has to know it is in one.

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

// Buyer-facing starting points. The floor leads, so the minimum is the first
// thing offered rather than something to be discovered by being refused.
const QUICK_AMOUNTS = [MIN_TOPUP_NGN, 5000, 10000, 20000];

export function CreditsPanel({
  balance,
  used,
  allowance,
  isGuest,
  referralCode,
  walletBalanceKobo,
  onTopUp,
  busy,
}: {
  /** What this viewer has. For a guest this is their browser-side balance. */
  balance: number | null;
  /** What they have already spent — the meter's other half. */
  used: number;
  allowance?: AllowanceSummary | null;
  isGuest: boolean;
  /** The signed-in buyer's own referral code, when they have one. Null for a
   *  guest, for a vendor, and for buyers who predate referrals — ReferralCard
   *  renders nothing rather than an empty link. */
  referralCode: string | null;
  /** The VENDOR's lead wallet, in kobo. Null for guests and buyers, who have
   *  no wallet — which is exactly what the funding choice branches on, so it
   *  can never be offered to someone with nothing to spend. */
  walletBalanceKobo: number | null;
  onTopUp: (amountNgn: number, source?: "card" | "wallet") => void;
  /** True while a checkout is opening. */
  busy: boolean;
}) {
  const [amount, setAmount] = useState("");

  // A vendor, and only a vendor, sees a funding choice. The wallet is money
  // they already keep with Velte for lead charges; making them re-enter a
  // card to spend it is the friction that stops a vendor using their own
  // product.
  const isVendor = !isGuest && walletBalanceKobo !== null;

  const numericAmount = Number(amount);
  // Whole naira only — the same `Number.isInteger` the backend validates on, so
  // a decimal amount disables the button here rather than failing after a
  // round trip.
  const isValid =
    Number.isInteger(numericAmount) &&
    numericAmount >= MIN_TOPUP_NGN &&
    numericAmount <= MAX_TOPUP_NGN;
  // The SAME function the backend charges by (creditPacks.ts), so the estimate
  // under the field is the number of credits that actually arrive, not a
  // second arithmetic that could drift from it.
  const creditsBought = creditsForAmount(numericAmount);
  const walletCovers =
    walletBalanceKobo !== null && walletBalanceKobo >= numericAmount * 100;

  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 sm:px-8">
      <div className="mt-8 text-center sm:mt-12">
        <h1 className="text-3xl font-bold tracking-tight text-balance text-ink sm:text-[2.4rem] sm:leading-[1.1]">
          Only pay when you&apos;re shopping
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-pretty text-gray-600 sm:text-base">
          Purchased credits don&apos;t expire. Signed-in free accounts get 10
          more each day — top up when you need more.
        </p>
      </div>

      {/* The meter. One ring, one number — a buyer should never have to work
          out which of six allowances applies to what they are about to do,
          and now they can see how much of their own they have spent. */}
      <CreditsDonut
        balance={balance}
        used={used}
        isGuest={isGuest}
        allowance={allowance}
      />

      {/* On desktop: referral card directly under the balance. On mobile: moved below top-up. */}
      <div className="hidden md:block">
        <ReferralCard code={referralCode} />
      </div>

      {/* A vendor's credits are EARNED, not granted for signing up, and
          saying so turns the balance into a reason to finish their catalogue
          — which is the thing Velte most needs from them. Only shown to
          vendors: it is meaningless to a buyer and would read as a tier
          table, which is what this whole model replaced. */}
      {isVendor && (
        <div className="mt-4 rounded-2xl border border-gray-200 bg-surface p-5">
          <h2 className="text-sm font-semibold text-ink">
            Your listings earn credits
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
            The more you have on Velte, the more search you get — and you keep
            whatever you have already earned.
          </p>
          <ul className="mt-3 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
            {/* Cheapest first, so it reads as a ladder to climb rather than a
                target already missed. */}
            {[...VENDOR_CATALOG_GRANTS]
              .reverse()
              .map(({ minOfferings, credits }) => (
                <li
                  key={minOfferings}
                  className="flex items-baseline justify-between gap-3 bg-surface px-4 py-2.5"
                >
                  <span className="text-sm text-gray-700">
                    {minOfferings === 0
                      ? "Getting started"
                      : `${minOfferings}+ listings`}
                  </span>
                  <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-ink">
                    {credits}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}

      {/* Top up — SIGNED-IN ONLY (2026-08-31).
          //
          // A guest used to see the pack grid too, and every pack was a dead
          // button: /api/credits/checkout 401s without a session, so a tap
          // opened nothing and said nothing. The step in front of paying is
          // having an account to put the credits on, so a guest is offered
          // that instead.
          //
          // No longer pitched as a credit BONUS (2026-09-06) — signing in
          // used to hand a guest more credits on top of what they already
          // had; now a guest already starts with the full, real-price
          // allowance (see credits.ts's GUEST_CREDITS/SIGNUP_CREDITS note),
          // so there is nothing extra to promise here. The honest pitch is
          // what an account actually adds: it keeps what a guest can't —
          // their history — and it's the only way to buy more once the free
          // ten are gone. */}
      {isGuest ? (
        <div className="mt-8 rounded-2xl border border-gray-200 bg-surface p-5 text-center">
          <h2 className="text-sm font-semibold text-ink">
            Sign in to keep going
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-gray-600">
            Keep your search history, and top up whenever you need more.
          </p>
          <div className="mx-auto mt-4 flex max-w-xs justify-center">
            <Link
              href="/auth/login?redirect=/chat"
              className="inline-flex items-center justify-center rounded-xl bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 text-sm font-semibold shadow-md shadow-orange-500/20 transition-colors"
            >
              Sign in
            </Link>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Top-ups start at {naira(MIN_TOPUP_NGN)} for{" "}
            {creditsForAmount(MIN_TOPUP_NGN)} credits once you&apos;re in.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 rounded-2xl border border-gray-200 bg-surface p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold text-ink">Top up</h2>
              {isVendor && (
                <p className="shrink-0 text-xs text-gray-500">
                  Wallet: {naira(Math.floor(walletBalanceKobo / 100))}
                </p>
              )}
            </div>

            <label
              htmlFor="topup-amount"
              className="mt-4 block text-sm font-medium text-ink"
            >
              Amount (₦)
            </label>
            <input
              id="topup-amount"
              type="number"
              inputMode="numeric"
              min={MIN_TOPUP_NGN}
              max={MAX_TOPUP_NGN}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`e.g. ${MIN_TOPUP_NGN}`}
              className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-ink focus:border-transparent focus:ring-2 focus:ring-orange-300 focus:outline-none"
            />
            {amount.trim() !== "" && !isValid && (
              <p className="mt-1.5 text-xs text-red-500">
                {numericAmount > MAX_TOPUP_NGN
                  ? `The most you can top up at once is ${naira(MAX_TOPUP_NGN)}.`
                  : numericAmount >= MIN_TOPUP_NGN
                    ? "Enter a whole naira amount."
                    : `Minimum top-up is ${naira(MIN_TOPUP_NGN)}.`}
              </p>
            )}

            {/* The estimate is the point of the field: an amount is abstract,
              the credits it buys are what the buyer is actually paying for. */}
            {creditsBought > 0 && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50 px-3.5 py-2.5">
                <span className="text-xs text-orange-700">You&apos;ll get</span>
                <span className="text-sm font-bold text-orange-600">
                  {creditsBought.toLocaleString("en-NG")} credits
                </span>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK_AMOUNTS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setAmount(String(v))}
                  className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-orange-300 hover:text-orange-600"
                >
                  {naira(v)}
                </button>
              ))}
            </div>

            {/* A BUYER has one way to pay, so there is a single full-width
              button and nothing asks them to choose. A vendor gets two, and
              the wallet leads because it is the one that does not make them
              find a card. */}
            <div className="mt-4 flex gap-2">
              {isVendor && (
                <button
                  type="button"
                  onClick={() => onTopUp(numericAmount, "wallet")}
                  disabled={!isValid || busy}
                  className="flex-1 cursor-pointer rounded-full bg-orange-500 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy
                    ? "Paying…"
                    : walletCovers
                      ? "Pay from wallet"
                      : "Wallet (low)"}
                </button>
              )}
              <button
                type="button"
                onClick={() => onTopUp(numericAmount, "card")}
                disabled={!isValid || busy}
                className={cn(
                  "flex-1 cursor-pointer rounded-full px-3 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                  isVendor
                    ? "border border-gray-200 text-ink hover:bg-gray-50"
                    : "bg-orange-500 text-white hover:bg-orange-600",
                )}
              >
                {busy && !isVendor ? "Opening…" : "Top up"}
              </button>
            </div>

            <p className="mt-3 text-xs text-gray-500">
              {isVendor &&
                "Wallet payments come out of the balance you keep for leads, and never change your cost per lead. "}
              Pay by card or bank transfer through Paystack. Credits never
              expire, and there is no recurring charge — nothing renews unless
              you buy again.
            </p>
          </div>

          {/* On mobile: referral card at the bottom, after top-up. */}
          <div className="md:hidden">
            <ReferralCard code={referralCode} />
          </div>
        </>
      )}
    </div>
  );
}
