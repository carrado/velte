"use client";

import { CheckCircleIcon, TruckIcon } from "@/components/icons";
import { cn, formatNaira } from "@/lib/utils";
import type { DeliveryOption, FleetVehicleType } from "@/types/logistics";

const VEHICLE_LABEL: Record<FleetVehicleType, string> = {
  bike: "Bike",
  car: "Car",
  van: "Van",
  truck: "Truck",
};

/** The Velte delivery companies a buyer can pick between, cheapest first.
 *  Shared by the "bring your own logistics" step on a product page and the
 *  "pick another company" step on an order whose first company fell through. */
export function DeliveryOptionList({
  options,
  selectedId,
  onSelect,
  disabled,
}: {
  options: DeliveryOption[];
  selectedId?: string | null;
  onSelect: (option: DeliveryOption) => void;
  disabled?: boolean;
}) {
  const cheapest = options[0]?.feeKobo;
  return (
    <ul className="space-y-2.5">
      {options.map((option, i) => {
        const selected = option.firmId === selectedId;
        return (
          <li key={option.firmId}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelect(option)}
              aria-pressed={selected}
              className={cn(
                "group flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
                selected
                  ? "border-[#ff5500] bg-orange-50/70 ring-2 ring-orange-500/15 dark:bg-orange-950/20"
                  : "border-gray-200 bg-surface hover:border-orange-400 dark:border-white/10",
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  selected
                    ? "bg-[#ff5500] text-white"
                    : "bg-orange-50 text-[#ff5500] dark:bg-orange-950/40",
                )}
              >
                {selected ? (
                  <CheckCircleIcon size={20} weight="fill" />
                ) : (
                  <TruckIcon size={20} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-sm font-extrabold text-ink">
                    {option.companyName}
                  </span>
                  {i === 0 &&
                    options.length > 1 &&
                    option.feeKobo === cheapest && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                        Lowest price
                      </span>
                    )}
                </span>
                <span className="mt-0.5 block text-[11px] text-gray-500 dark:text-ink/60">
                  {option.vehicleTypes.length > 0
                    ? option.vehicleTypes
                        .map((t) => VEHICLE_LABEL[t] ?? t)
                        .join(" · ")
                    : "Vetted by Velte"}
                  {option.distanceKm != null &&
                    ` · ${option.estimated ? "≈ " : ""}${Math.round(option.distanceKm)} km`}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-black text-ink">
                  {formatNaira(option.feeKobo)}
                </span>
                {option.estimated && (
                  <span className="block text-[10px] font-semibold text-gray-500 dark:text-ink/60">
                    estimate
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
