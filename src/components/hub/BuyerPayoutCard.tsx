"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { syncSession } from "@/lib/sessionSync";
import { useBuyerStore } from "@/store/buyerStore";
import type { PayoutAccount } from "@/types/payout";

interface Bank {
  name: string;
  code: string;
}

async function readJson(res: Response) {
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.error || "Something went wrong.");
  }
  return json;
}

/** The buyer's saved payout account, read from the session payload
 *  (`buyer.payout`) rather than a request of its own. `isLoading` covers a
 *  buyer whose record arrived without it (a sign-in response): the session is
 *  re-read once so a saved account is never shown as missing. */
export function useBuyerPayoutAccount() {
  const buyerId = useBuyerStore((state) => state.buyer?.id);
  const payout = useBuyerStore((state) => state.buyer?.payout);
  const unknown = Boolean(buyerId) && payout === undefined;

  useEffect(() => {
    if (unknown) void syncSession({ force: true });
  }, [unknown]);

  return { data: payout ?? null, isLoading: unknown };
}

/** Bank account for a gig bounty, shown inside the proposal modal. */
export function BuyerPayoutField() {
  const account = useBuyerPayoutAccount();
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [resolvedName, setResolvedName] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);
  const [editing, setEditing] = useState(false);

  const payout = account.data;
  const showForm = editing || !payout;

  const banks = useQuery({
    queryKey: ["buyer-payout-banks"],
    queryFn: async () => {
      const json = await readJson(await fetch("/api/buyer-payouts/banks"));
      return (json?.data?.banks ?? []) as Bank[];
    },
    enabled: showForm,
  });

  const ready = Boolean(bankCode) && /^\d{10}$/.test(accountNumber);

  useEffect(() => {
    if (!showForm || !ready) {
      setResolvedName(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setResolving(true);
      try {
        const json = await readJson(
          await fetch("/api/buyer-payouts/resolve", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ bankCode, accountNumber }),
          }),
        );
        if (!cancelled) setResolvedName(json?.data?.accountName ?? null);
      } catch (err) {
        if (!cancelled) {
          setResolvedName(null);
          toast.error(
            err instanceof Error ? err.message : "Couldn't find that account.",
          );
        }
      } finally {
        if (!cancelled) setResolving(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [bankCode, accountNumber, ready, showForm]);

  const save = useMutation({
    mutationFn: async () => {
      const json = await readJson(
        await fetch("/api/buyer-payouts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bankCode, accountNumber }),
        }),
      );
      return json?.data?.payout as PayoutAccount;
    },
    onSuccess: (saved) => {
      toast.success("Payout account saved. Bounties will be sent there.");
      setEditing(false);
      setAccountNumber("");
      setBankCode("");
      setResolvedName(null);
      useBuyerStore.getState().setBuyerPayout(saved);
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Couldn't save that account.",
      );
    },
  });

  if (account.isLoading) {
    return (
      <div className="h-9 w-48 animate-pulse rounded-full bg-gray-100 dark:bg-white/10" />
    );
  }

  if (payout && !showForm) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span className="truncate">
            {payout.accountName} · {payout.bankName}{" "}
            {payout.accountNumberMasked}
          </span>
        </span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-xs font-bold text-[#FF6B00] cursor-pointer"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50/80 p-3.5 dark:border-white/10 dark:bg-white/5">
      <div>
        <p className="text-sm font-bold text-ink">Where we pay you</p>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-ink/60">
          The bounty is transferred here after the vendor approves your work.
        </p>
      </div>
      <label className="block text-xs font-bold text-ink">
        Bank
        <select
          value={bankCode}
          onChange={(e) => setBankCode(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-gray-200 bg-surface p-2.5 text-sm font-normal text-ink focus:border-orange-500 focus:outline-none dark:border-white/10"
        >
          <option value="">Select your bank</option>
          {(banks.data ?? []).map((bank) => (
            <option key={bank.code} value={bank.code}>
              {bank.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-bold text-ink">
        Account number
        <input
          inputMode="numeric"
          maxLength={10}
          value={accountNumber}
          onChange={(e) =>
            setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
          }
          placeholder="10 digits"
          className="mt-1.5 w-full rounded-xl border border-gray-200 bg-surface p-2.5 text-sm font-normal text-ink placeholder:text-gray-400 focus:border-orange-500 focus:outline-none dark:border-white/10"
        />
      </label>
      {resolving && (
        <p className="text-xs text-gray-500">Checking that account…</p>
      )}
      {resolvedName && (
        <p className="text-sm font-semibold text-ink">{resolvedName}</p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!resolvedName || save.isPending || resolving}
          onClick={() => save.mutate()}
          className="rounded-xl bg-[#FF6B00] px-4 py-2 text-sm font-bold text-white disabled:opacity-50 cursor-pointer"
        >
          {save.isPending ? "Saving…" : "Save account"}
        </button>
        {payout && (
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setAccountNumber("");
              setBankCode("");
              setResolvedName(null);
            }}
            className="text-xs font-semibold text-gray-500 cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
