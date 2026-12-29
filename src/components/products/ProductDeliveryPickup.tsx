"use client";

import type { ReactNode } from "react";
import {
  CrownIcon,
  MapPinIcon,
  PackageIcon,
  TruckIcon,
} from "@/components/icons";
import {
  BikeIcon as Bike,
  ShieldCheckIcon as ShieldCheck,
  ArrowRightIcon as ArrowRight,
  InfoIcon as Info,
  BuildingIcon as Building2,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import type { DeliveryMethod } from "@/types/product";
import type { DeliveryCheck } from "@/types/logistics";
import { DeliveryStateSelect } from "@/components/products/DeliveryStateSelect";

export interface AdminDeliveryOption {
  id: string;
  name: string;
  feeKobo: number;
  estimatedDelivery?: string;
  logo?: string;
}

export type DeliveryInfo = {
  method: DeliveryMethod;
  areas: string[];
  note: string | null;
  /** Dynamically loaded delivery tiers from database configured by admin */
  adminOptions?: AdminDeliveryOption[];
};

function AreasAndNote({ areas, note }: Pick<DeliveryInfo, "areas" | "note">) {
  if (areas.length === 0 && !note) return null;
  return (
    <div className="mt-3 space-y-2 border-t border-gray-100 dark:border-white/5 pt-3">
      {areas.length > 0 && (
        <div className="flex flex-wrap items-start gap-1.5">
          <MapPinIcon size={14} className="mt-0.5 shrink-0 text-gray-400" />
          <div className="flex flex-wrap gap-1.5">
            {areas.map((area) => (
              <span
                key={area}
                className="rounded-md bg-gray-100 dark:bg-white/5 px-2 py-0.5 text-xs font-medium text-gray-700 dark:text-ink/80"
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      )}
      {note && (
        <p className="text-xs leading-relaxed text-gray-500 dark:text-ink/60">
          {note}
        </p>
      )}
    </div>
  );
}

function MethodHeader({
  icon,
  title,
  body,
  accent,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  accent: string;
}) {
  return (
    <div className="flex gap-3 items-start">
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
          accent,
        )}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-bold text-ink">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-gray-500 dark:text-ink/60">
          {body}
        </p>
      </div>
    </div>
  );
}

function IncludedBlock({ delivery }: { delivery: DeliveryInfo }) {
  return (
    <div className="space-y-3">
      <MethodHeader
        icon={
          <TruckIcon
            size={18}
            className="text-emerald-600 dark:text-emerald-400"
          />
        }
        accent="bg-emerald-50 dark:bg-emerald-950/40"
        title="Delivery included by vendor"
        body="This seller delivers this product directly to your location. No separate courier booking required."
      />
      <AreasAndNote areas={delivery.areas} note={delivery.note} />
      <div className="rounded-xl bg-gray-50 dark:bg-white/2 p-2.5 text-xs text-gray-500 dark:text-ink/60 flex items-center gap-2">
        <Info size={14} className="shrink-0 text-gray-400" />
        <span>
          Delivery fee is included in the price or coordinated via chat.
        </span>
      </div>
    </div>
  );
}

export function ProductDeliveryPickup({
  delivery,
  onOpenByol,
  deliveryState = "",
  onDeliveryStateChange,
  check = null,
  checking = false,
  onPickup,
  pickupSelected = false,
}: {
  delivery?: DeliveryInfo | null;
  onOpenByol?: () => void;
  /** The state the order is going to. */
  deliveryState?: string;
  onDeliveryStateChange?: (state: string) => void;
  /** Whether a rider / in-person pickup is allowed for that state. */
  check?: DeliveryCheck | null;
  checking?: boolean;
  /** Buyer chose to collect it themselves. */
  onPickup?: () => void;
  pickupSelected?: boolean;
}) {
  const resolved: DeliveryInfo = {
    method: delivery?.method ?? "none",
    areas: delivery?.areas ?? [],
    note: delivery?.note ?? null,
    adminOptions: delivery?.adminOptions ?? [],
  };

  const hasAdminOptions = Boolean(
    resolved.adminOptions && resolved.adminOptions.length > 0,
  );

  return (
    <section
      className="min-w-0 rounded-2xl border border-gray-200 dark:border-white/10 bg-surface p-3 sm:p-5"
      aria-labelledby="delivery-pickup-heading"
    >
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TruckIcon size={16} className="text-[#ff5500]" />
          <h2
            id="delivery-pickup-heading"
            className="text-sm font-bold text-ink"
          >
            Delivery &amp; Logistics
          </h2>
        </div>
      </div>

      {/* When vendor has included delivery */}
      {resolved.method === "included" && <IncludedBlock delivery={resolved} />}

      {/* When delivery method is none or standard */}
      {resolved.method !== "included" && (
        <div className="space-y-4">
          {/* Admin delivery options list (from DB) — currently empty if not set */}
          {hasAdminOptions ? (
            <div className="space-y-2">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
                Available Platform Couriers
              </p>
              <div className="space-y-2">
                {resolved.adminOptions!.map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-gray-100 dark:border-white/5 bg-gray-50/60 dark:bg-white/2"
                  >
                    <div className="flex items-center gap-2.5">
                      <Building2 size={16} className="text-gray-400" />
                      <div>
                        <p className="text-xs font-bold text-ink">{opt.name}</p>
                        {opt.estimatedDelivery && (
                          <p className="text-[11px] text-gray-500">
                            {opt.estimatedDelivery}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#ff5500]">
                      ₦{(opt.feeKobo / 100).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/2 p-3.5 text-center">
              <p className="text-xs font-medium text-gray-500 dark:text-ink/60 leading-relaxed">
                No delivery courier is available for this route right now. You
                can still arrange your own rider with BYOL below.
              </p>
            </div>
          )}

          {/* Where is it going? Decides who may carry it: a rider or your own
              pickup only inside the vendor's state; across states, a company. */}
          <div className="min-w-0 rounded-2xl border border-gray-200 dark:border-white/10 p-3 sm:p-4">
            <label
              htmlFor="delivery-state"
              className="block text-xs font-bold text-ink"
            >
              Which state is this going to?
            </label>
            <div className="mt-2">
              <DeliveryStateSelect
                id="delivery-state"
                value={deliveryState}
                onChange={(s) => onDeliveryStateChange?.(s)}
              />
            </div>
            {deliveryState && checking && !check && (
              <p className="mt-2 text-[11px] text-gray-500">Checking…</p>
            )}
            {deliveryState && check && !check.personalRider && (
              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-amber-700 dark:text-amber-400">
                <Info size={13} className="mt-px shrink-0" />
                <span>{check.reason}</span>
              </p>
            )}
            {deliveryState && check?.pickup && (
              <button
                type="button"
                onClick={onPickup}
                className={cn(
                  "mt-3 flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer",
                  pickupSelected
                    ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/20"
                    : "border-gray-200 dark:border-white/10 hover:border-emerald-500",
                )}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
                  <PackageIcon
                    size={18}
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-ink">
                    {pickupSelected
                      ? "Picking it up yourself"
                      : "Pick it up yourself"}
                  </span>
                  <span className="block text-[11px] leading-snug text-gray-500 dark:text-ink/60">
                    Collect it from the vendor in {check.vendorState}. You get a
                    pickup PIN after you pay.
                  </span>
                </span>
              </button>
            )}
          </div>

          {/* BYOL Highlight Banner & CTA Interface */}
          <div className="min-w-0 rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-50/70 via-amber-50/40 to-transparent dark:from-orange-950/20 dark:via-white/2 dark:to-transparent p-3 sm:p-4">
            <div className="flex items-start gap-2.5 sm:gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#ff5500] text-white shadow-xs sm:h-9 sm:w-9">
                <Bike size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold leading-snug text-ink">
                  Bring Your Own Logistics (BYOL)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-ink/70">
                  Send a delivery company, or a rider you know when the order
                  stays inside the vendor&apos;s state. Velte generates a secret
                  6-digit pickup code for secure seller handover.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenByol}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#ff5500] px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-orange-600 active:scale-95 cursor-pointer sm:w-auto sm:py-1.5"
            >
              <span>Arrange Courier (BYOL)</span>
              <ArrowRight size={13} />
            </button>
            <p className="mt-2 text-[11px] font-medium text-gray-500 dark:text-ink/50">
              No extra platform fee
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
