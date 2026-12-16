"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  AlertCircleIcon,
  CheckIcon,
  CopyIcon,
  KeyRoundIcon,
  TruckIcon,
} from "@/components/icons";
import { DeliveryOptionList } from "@/components/delivery/DeliveryOptionList";
import { queryKeys } from "@/lib/query-keys";
import { cn, formatNaira } from "@/lib/utils";
import { cartApi } from "@/services/cart";
import type { CartOrder, OrderDelivery } from "@/types/cart";

/* The buyer's view of a Velte delivery company carrying their order: where the
   job stands, the code to read out at the door, and — if the company declined
   or never answered — a way to pick another without losing the payment. */

const STEPS = [
  { label: "Booked" },
  { label: "Accepted" },
  { label: "Collected" },
  { label: "On the way" },
  { label: "Delivered" },
] as const;

/** How many of the five steps are done. */
function done(d: OrderDelivery): number {
  if (d.deliveredAt || d.status === "delivered" || d.status === "completed")
    return 5;
  if (d.inTransitAt || d.status === "in_transit") return 4;
  if (d.pickedUpAt || d.status === "picked_up") return 3;
  if (d.acceptedAt || d.status === "accepted") return 2;
  return 1;
}

function timeLeft(iso: string | null, now: number): string | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return null;
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${Math.max(mins, 1)}m`;
  const h = Math.floor(mins / 60);
  return mins % 60 ? `${h}h ${mins % 60}m` : `${h}h`;
}

function DeliveryCode({ code, firmName }: { code: string; firmName: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-2xl border border-orange-200 bg-orange-50/60 px-4 py-3.5 dark:border-orange-500/30 dark:bg-orange-950/20">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-700 dark:text-orange-300">
        <KeyRoundIcon size={14} />
        Your delivery code
      </p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p
          className="font-mono text-3xl font-extrabold tracking-[0.3em] text-ink"
          aria-label={`Delivery code ${code.split("").join(" ")}`}
        >
          {code}
        </p>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-orange-300 bg-surface px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-50"
        >
          {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-gray-600 dark:text-ink/70">
        Read this to {firmName} only when the parcel is in your hands. It&apos;s
        what tells us you got it, and it releases their payment.
      </p>
    </div>
  );
}

function PickAnother({ order }: { order: CartOrder }) {
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<string | null>(null);

  const options = useQuery({
    queryKey: ["delivery-reassign", order.id],
    queryFn: () => cartApi.deliveryOptions(order.id),
    retry: false,
  });

  const reassign = useMutation({
    mutationFn: (firmId: string) => cartApi.reassignDelivery(order.id, firmId),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.cart.buyerOrders,
      });
      toast.success(
        `${updated.byol?.courierName ?? "The company"} has been asked.`,
      );
    },
    onError: (err: unknown) =>
      toast.error(
        err instanceof Error ? err.message : "Couldn't switch company.",
      ),
  });

  if (options.isPending) {
    return (
      <div className="h-16 animate-pulse rounded-xl bg-gray-100 dark:bg-white/5" />
    );
  }
  const list = options.data?.options ?? [];

  if (options.isError || list.length === 0) {
    return (
      <p className="text-xs leading-relaxed text-gray-600 dark:text-ink/70">
        {options.isError && options.error instanceof Error
          ? options.error.message
          : "No other company covers this route for what you've paid right now."}{" "}
        Your payment is safe. Check back shortly, or{" "}
        <a
          href="/contact"
          className="font-semibold text-orange-600 hover:underline"
        >
          contact support
        </a>{" "}
        to cancel for a refund.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <DeliveryOptionList
        options={list}
        selectedId={picked}
        onSelect={(o) => setPicked(o.firmId)}
        disabled={reassign.isPending}
      />
      <p className="text-[11px] text-gray-500 dark:text-ink/60">
        You already paid {formatNaira(options.data?.paidFeeKobo ?? 0)} for
        delivery. These companies cost that or less, and nothing more is
        charged.
      </p>
      <button
        type="button"
        disabled={!picked || reassign.isPending}
        onClick={() => picked && reassign.mutate(picked)}
        className="w-full cursor-pointer rounded-full bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {reassign.isPending ? "Switching…" : "Use this company"}
      </button>
    </div>
  );
}

export function OrderDeliveryCard({
  order,
  now,
}: {
  order: CartOrder;
  now: number;
}) {
  const d = order.delivery;
  if (!d) return null;

  const firm = d.firmName || order.byol?.courierName || "Your delivery company";

  if (d.needsNewFirm) {
    const why =
      d.lastOutcome === "declined"
        ? `${firm} can't take this delivery.`
        : d.lastOutcome === "expired"
          ? `${firm} didn't respond in time.`
          : `${firm} is no longer available.`;
    return (
      <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-400/20 dark:bg-amber-500/10">
        <div className="flex items-start gap-2.5">
          <AlertCircleIcon
            size={18}
            className="mt-0.5 shrink-0 text-amber-600"
          />
          <div>
            <p className="text-sm font-bold text-ink">{why}</p>
            <p className="mt-0.5 text-xs text-gray-600 dark:text-ink/70">
              Your order and payment are safe. Pick another company to carry it.
            </p>
          </div>
        </div>
        <PickAnother order={order} />
      </div>
    );
  }

  const progress = done(d);
  const terminal =
    d.status === "declined" ||
    d.status === "expired" ||
    d.status === "cancelled";
  const left = d.status === "offered" ? timeLeft(d.offerExpiresAt, now) : null;

  return (
    <div className="space-y-3.5 rounded-2xl border border-gray-200 bg-gray-50/60 p-4 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-sm font-bold text-ink">
          <TruckIcon size={17} className="shrink-0 text-orange-500" />
          <span className="truncate">{firm}</span>
        </p>
        <span className="shrink-0 text-xs font-semibold text-gray-600 dark:text-ink/70">
          Delivery {formatNaira(d.feeKobo)}
        </span>
      </div>

      {!terminal && (
        <ol className="grid grid-cols-5 gap-1" aria-label="Delivery progress">
          {STEPS.map((step, i) => {
            const complete = i < progress;
            const current = i === progress;
            return (
              <li
                key={step.label}
                className="relative flex flex-col items-center"
              >
                {i > 0 && (
                  <span
                    className={cn(
                      "absolute right-1/2 top-[9px] h-0.5 w-full",
                      i <= progress
                        ? "bg-orange-500"
                        : "bg-gray-200 dark:bg-white/10",
                    )}
                  />
                )}
                <span
                  className={cn(
                    "relative z-10 flex size-5 items-center justify-center rounded-full text-[9px] font-black",
                    complete && "bg-orange-500 text-white",
                    current && "border-2 border-orange-500 bg-surface",
                    !complete &&
                      !current &&
                      "border-2 border-gray-200 bg-surface dark:border-white/10",
                  )}
                >
                  {complete && <CheckIcon size={11} weight="bold" />}
                </span>
                <span
                  className={cn(
                    "mt-1.5 text-center text-[10px] font-semibold leading-tight",
                    complete || current ? "text-ink" : "text-gray-400",
                  )}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <p className="text-xs leading-relaxed text-gray-600 dark:text-ink/70">
        {d.status === "offered"
          ? left
            ? `Waiting for ${firm} to accept. They have ${left} to respond; if they don't, you can pick another company.`
            : `Waiting for ${firm} to respond.`
          : d.status === "accepted"
            ? order.status === "paid"
              ? `${firm} is booked. They'll collect once the vendor confirms your order.`
              : `${firm} is on their way to collect from the vendor.`
            : d.status === "picked_up"
              ? `${firm} has collected your order and is about to set off.`
              : d.status === "in_transit"
                ? `${firm} is on the way to you.`
                : d.status === "delivered" || d.status === "completed"
                  ? `${firm} marked this delivered.`
                  : "This delivery was cancelled."}
      </p>

      {d.deliveryCode && <DeliveryCode code={d.deliveryCode} firmName={firm} />}
    </div>
  );
}
