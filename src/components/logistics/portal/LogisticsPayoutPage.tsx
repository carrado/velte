"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  AlertCircleIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  LandmarkIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  TrashIcon,
} from "@/components/icons";
import { fieldClass } from "@/components/logistics/formParts";
import {
  firmKeys,
  PageHeader,
  useLogisticsPortal,
} from "@/components/logistics/portal/LogisticsShell";
import { cn, formatNaira } from "@/lib/utils";
import {
  fetchFirmBanks,
  fetchFirmPayout,
  removeFirmPayout,
  resolveFirmAccount,
  saveFirmPayout,
} from "@/services/logisticsJobs";
import type { FirmBank } from "@/types/logistics";

function BankPicker({
  banks,
  value,
  onChange,
  loading,
}: {
  banks: FirmBank[];
  value: FirmBank | null;
  onChange: (bank: FirmBank) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (
      q ? banks.filter((b) => b.name.toLowerCase().includes(q)) : banks
    ).slice(0, 60);
  }, [banks, query]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={loading || banks.length === 0}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          fieldClass,
          "flex items-center justify-between gap-2 text-left cursor-pointer",
          !value && "text-gray-400",
        )}
      >
        <span className="truncate">
          {value
            ? value.name
            : loading
              ? "Loading banks…"
              : banks.length === 0
                ? "Couldn't load banks — reload the page"
                : "Select your bank"}
        </span>
        <ChevronDownIcon
          size={14}
          className={cn(
            "shrink-0 text-gray-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-gray-200 dark:border-white/10 bg-surface shadow-xl">
          <div className="flex items-center gap-2 border-b border-gray-100 dark:border-white/10 px-3 py-2">
            <SearchIcon size={15} className="text-gray-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search banks"
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-gray-400"
            />
          </div>
          <div className="max-h-60 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-3 text-sm text-gray-500">
                No bank matches that.
              </p>
            ) : (
              filtered.map((b) => (
                <button
                  key={b.code}
                  type="button"
                  onClick={() => {
                    onChange(b);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={cn(
                    "block w-full rounded-lg px-3 py-2 text-left text-sm cursor-pointer transition-colors",
                    value?.code === b.code
                      ? "bg-orange-50 font-bold text-[#ff5500] dark:bg-orange-500/10"
                      : "text-ink hover:bg-gray-100 dark:hover:bg-white/5",
                  )}
                >
                  {b.name}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function PayoutForm({
  onSaved,
  onCancel,
}: {
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const queryClient = useQueryClient();
  const [bank, setBank] = useState<FirmBank | null>(null);
  const [accountNumber, setAccountNumber] = useState("");

  const banks = useQuery({
    queryKey: ["logistics", "banks"],
    queryFn: fetchFirmBanks,
    staleTime: 24 * 60 * 60 * 1000,
  });

  const complete = Boolean(bank) && /^\d{10}$/.test(accountNumber);

  // Ask the bank who owns it: the firm never types its own account name, so
  // this preview is the one moment a mistyped number gets caught.
  const resolved = useQuery({
    queryKey: ["logistics", "resolve", bank?.code, accountNumber],
    queryFn: () => resolveFirmAccount({ bankCode: bank!.code, accountNumber }),
    enabled: complete,
    retry: false,
    staleTime: Infinity,
  });

  const save = useMutation({
    mutationFn: () => saveFirmPayout({ bankCode: bank!.code, accountNumber }),
    onSuccess: (payout) => {
      queryClient.setQueryData(firmKeys.payout, payout);
      void queryClient.invalidateQueries({ queryKey: firmKeys.overview });
      toast.success("Payout account saved");
      onSaved();
    },
    onError: (err: unknown) =>
      toast.error(
        err instanceof Error ? err.message : "Couldn't save that account.",
      ),
  });

  const canSave = Boolean(resolved.data?.accountName) && !resolved.isFetching;

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1.5 block text-xs font-bold text-ink">Bank</label>
        <BankPicker
          banks={banks.data ?? []}
          value={bank}
          onChange={setBank}
          loading={banks.isPending}
        />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-bold text-ink">
          Account number
        </label>
        <input
          inputMode="numeric"
          value={accountNumber}
          onChange={(e) =>
            setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
          }
          placeholder="0123456789"
          className={fieldClass}
        />
        <p className="mt-1 text-[11px] text-gray-500 dark:text-ink/60">
          10 digits. We confirm the account name with your bank.
        </p>
      </div>

      {complete && resolved.isFetching && (
        <p className="flex items-center gap-2 text-xs text-gray-500">
          <RefreshIcon size={13} className="animate-spin" />
          Checking with {bank?.name}…
        </p>
      )}
      {complete && !resolved.isFetching && resolved.data && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-400/20 dark:bg-emerald-500/10">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Account name
          </p>
          <p className="mt-0.5 text-sm font-extrabold text-emerald-900 dark:text-emerald-100">
            {resolved.data.accountName}
          </p>
          <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-200">
            Make sure this is your company before saving.
          </p>
        </div>
      )}
      {complete && !resolved.isFetching && resolved.isError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-400/20 dark:bg-red-500/10 dark:text-red-300">
          <AlertCircleIcon size={15} className="mt-0.5 shrink-0" />
          {resolved.error instanceof Error
            ? resolved.error.message
            : "We couldn't find that account. Check the number and bank."}
        </div>
      )}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 dark:text-ink/70 dark:hover:bg-white/5 cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          disabled={!canSave || save.isPending}
          onClick={() => save.mutate()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#ff5500] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#e64d00] disabled:opacity-50 cursor-pointer"
        >
          {save.isPending ? (
            <>
              <RefreshIcon size={14} className="animate-spin" /> Saving…
            </>
          ) : (
            <>
              <CheckCircleIcon size={15} /> Save account
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function Money({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-4 shadow-xs">
      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-ink/50">
        {label}
      </p>
      <p className="mt-1 text-xl font-black tracking-tight text-ink">{value}</p>
      <p className="mt-1 text-[11px] leading-snug text-gray-500 dark:text-ink/60">
        {hint}
      </p>
    </div>
  );
}

export function LogisticsPayoutPage() {
  const { overview } = useLogisticsPortal();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const account = useQuery({
    queryKey: firmKeys.payout,
    queryFn: fetchFirmPayout,
  });

  const remove = useMutation({
    mutationFn: removeFirmPayout,
    onSuccess: () => {
      queryClient.setQueryData(firmKeys.payout, null);
      void queryClient.invalidateQueries({ queryKey: firmKeys.overview });
      toast.success("Payout account removed");
    },
    onError: (err: unknown) =>
      toast.error(err instanceof Error ? err.message : "Couldn't remove it."),
  });

  const earnings = overview?.earnings;
  const payout = account.data;

  return (
    <>
      <PageHeader
        title="Payouts"
        description="Velte holds the buyer's payment until the order is confirmed, then sends your delivery fee straight to this account."
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Money
          label="Paid out"
          value={earnings ? formatNaira(earnings.paidKobo) : "—"}
          hint="Already in your bank account."
        />
        <Money
          label="Releasing"
          value={earnings ? formatNaira(earnings.pendingKobo) : "—"}
          hint="Delivered. Sent once the buyer confirms or the 48-hour window ends."
        />
        <Money
          label="In progress"
          value={earnings ? formatNaira(earnings.inProgressKobo) : "—"}
          hint="Accepted jobs that haven't been delivered yet."
        />
      </div>

      <section className="mt-5 rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2">
          <LandmarkIcon size={18} className="text-[#ff5500]" />
          <h2 className="text-base font-extrabold text-ink">Payout account</h2>
        </div>

        {account.isPending ? (
          <div className="mt-4 h-24 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
        ) : account.isError ? (
          <p className="mt-4 text-sm text-gray-600 dark:text-ink/70">
            We couldn&apos;t load your payout account.{" "}
            <button
              type="button"
              onClick={() => void account.refetch()}
              className="font-bold text-[#ff5500] hover:underline cursor-pointer"
            >
              Try again
            </button>
          </p>
        ) : payout && !editing ? (
          <div className="mt-4">
            <div className="flex items-center gap-4 rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <ShieldCheckIcon size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-ink">
                  {payout.accountName}
                </p>
                <p className="truncate text-xs text-gray-600 dark:text-ink/70">
                  {payout.bankName} · {payout.accountNumberMasked}
                </p>
              </div>
              <span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300 sm:inline">
                Verified
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-xl border border-gray-200 dark:border-white/10 px-4 py-2 text-xs font-bold text-ink hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer"
              >
                Change account
              </button>
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      "Remove this payout account? New fees will wait until you add another.",
                    )
                  ) {
                    remove.mutate();
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/10 disabled:opacity-60 cursor-pointer"
              >
                <TrashIcon size={14} />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            {!payout && (
              <div className="mb-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-200">
                <AlertCircleIcon size={16} className="mt-0.5 shrink-0" />
                You can accept and complete jobs without one, but fees only
                leave Velte once there is an account to send them to.
              </div>
            )}
            <PayoutForm
              onSaved={() => setEditing(false)}
              onCancel={payout ? () => setEditing(false) : undefined}
            />
          </div>
        )}
      </section>
    </>
  );
}
