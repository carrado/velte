"use client";

import { useState } from "react";
import { toast } from "sonner";

import { CheckIcon, TruckIcon } from "@/components/icons";
import { Field, fieldClass } from "@/components/logistics/formParts";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { updateFleet } from "@/services/logisticsAccount";
import type { FleetVehicleType, LogisticsFleet } from "@/types/logistics";

const VEHICLE_TYPES: { id: FleetVehicleType; label: string }[] = [
  { id: "bike", label: "Bike" },
  { id: "car", label: "Car" },
  { id: "van", label: "Van" },
  { id: "truck", label: "Truck" },
];

const MAX_FLEET = 100_000;

function parseCount(raw: string): number | null {
  if (!/^\d+$/.test(raw.trim())) return null;
  const n = Number(raw);
  return n <= MAX_FLEET ? n : null;
}

export function LogisticsFleetSection({
  fleet,
  onChange,
}: {
  fleet: LogisticsFleet;
  onChange: (fleet: LogisticsFleet) => void;
}) {
  const [vehicles, setVehicles] = useState(String(fleet.vehicles));
  const [drivers, setDrivers] = useState(String(fleet.drivers));
  const [types, setTypes] = useState<FleetVehicleType[]>(fleet.types);
  const [errors, setErrors] = useState<{ vehicles?: string; drivers?: string }>(
    {},
  );
  const [saving, setSaving] = useState(false);

  const toggleType = (id: FleetVehicleType) =>
    setTypes((cur) =>
      cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id],
    );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    const v = parseCount(vehicles);
    const d = parseCount(drivers);
    const found: typeof errors = {};
    if (v === null) found.vehicles = `Enter a whole number up to ${MAX_FLEET}.`;
    if (d === null) found.drivers = `Enter a whole number up to ${MAX_FLEET}.`;
    setErrors(found);
    if (v === null || d === null) return;

    setSaving(true);
    try {
      const next = await updateFleet({ vehicles: v, drivers: d, types });
      onChange(next);
      toast.success("Fleet saved.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Couldn't save your fleet.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-5 shadow-xs sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-ink">
        <TruckIcon size={18} className="text-[#ff5500]" />
        Fleet
      </h2>
      <p className="mt-0.5 text-xs text-gray-500 dark:text-ink/60">
        How many vehicles and drivers you run, and what kinds.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Vehicles" htmlFor="fl-vehicles" error={errors.vehicles}>
            <input
              id="fl-vehicles"
              inputMode="numeric"
              value={vehicles}
              onChange={(e) => setVehicles(e.target.value)}
              className={fieldClass}
            />
          </Field>
          <Field label="Drivers" htmlFor="fl-drivers" error={errors.drivers}>
            <input
              id="fl-drivers"
              inputMode="numeric"
              value={drivers}
              onChange={(e) => setDrivers(e.target.value)}
              className={fieldClass}
            />
          </Field>
        </div>

        <Field label="Vehicle types">
          <div className="flex flex-wrap gap-2">
            {VEHICLE_TYPES.map(({ id, label }) => {
              const on = types.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggleType(id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer",
                    on
                      ? "border-[#ff5500] bg-orange-50 dark:bg-orange-950/40 text-[#ff5500]"
                      : "border-gray-200 dark:border-white/10 bg-surface text-ink hover:border-gray-300",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 items-center justify-center rounded-[5px] border",
                      on
                        ? "border-[#ff5500] bg-[#ff5500] text-white"
                        : "border-gray-300 dark:border-white/20",
                    )}
                  >
                    {on && <CheckIcon size={10} weight="bold" />}
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
        </Field>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#ff5500] hover:bg-orange-600 disabled:opacity-60 px-4 py-2.5 text-sm font-extrabold text-white cursor-pointer"
        >
          {saving ? "Saving…" : "Save fleet"}
        </button>
      </form>
    </section>
  );
}
