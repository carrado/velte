"use client";

import { useState } from "react";
import { toast } from "sonner";

import {
  MapPinIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons";
import {
  Field,
  OptionMenu,
  fieldClass,
} from "@/components/logistics/formParts";
import { ApiError } from "@/lib/api-client";
import { NIGERIA_STATES } from "@/lib/states";
import { cn, formatNaira } from "@/lib/utils";
import {
  addCoverage,
  removeCoverage,
  updateCoverage,
} from "@/services/logisticsAccount";
import type { CoverageArea } from "@/types/logistics";

const MAX_CITIES = 30;

/** "150" or "150.50" naira → kobo, or null when it is not a usable amount. */
function nairaToKobo(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return Math.round(Number(trimmed) * 100);
}

const koboToNairaText = (kobo: number) => String(kobo / 100);

function parseCities(raw: string): string[] {
  return raw
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
}

type FormErrors = Partial<
  Record<"state" | "cities" | "price" | "minimum", string>
>;

interface FormState {
  state: string;
  cities: string;
  price: string;
  minimum: string;
}

const EMPTY: FormState = { state: "", cities: "", price: "", minimum: "" };

function CoverageForm({
  areas,
  editing,
  onSaved,
  onCancel,
}: {
  areas: CoverageArea[];
  editing: CoverageArea | null;
  onSaved: (areas: CoverageArea[]) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(
    editing
      ? {
          state: editing.state,
          cities: editing.cities.join(", "),
          price: koboToNairaText(editing.pricePerKmKobo),
          minimum: koboToNairaText(editing.minimumChargeKobo),
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const taken = new Set(areas.map((a) => a.state));
  const stateOptions = (NIGERIA_STATES as readonly string[]).filter(
    (s) => !taken.has(s),
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    const found: FormErrors = {};
    const pricePerKmKobo = nairaToKobo(form.price);
    const minimumChargeKobo = nairaToKobo(form.minimum);
    const cities = parseCities(form.cities);
    if (!editing && !form.state) found.state = "Choose a state.";
    if (pricePerKmKobo === null) found.price = "Enter an amount, e.g. 150.";
    if (minimumChargeKobo === null)
      found.minimum = "Enter an amount, e.g. 2000.";
    if (cities.length > MAX_CITIES)
      found.cities = `List at most ${MAX_CITIES} cities.`;
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (pricePerKmKobo === null || minimumChargeKobo === null) return;

    setSaving(true);
    try {
      const result = editing
        ? await updateCoverage(editing.id, {
            cities,
            pricePerKmKobo,
            minimumChargeKobo,
          })
        : await addCoverage({
            state: form.state,
            cities,
            pricePerKmKobo,
            minimumChargeKobo,
          });
      toast.success(editing ? "Coverage updated." : `${form.state} added.`);
      onSaved(result.areas);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Couldn't save that area.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-2xl border border-orange-200/70 dark:border-white/10 bg-orange-50/40 dark:bg-white/5 p-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="State" required error={errors.state}>
          {editing ? (
            <input
              value={editing.state}
              readOnly
              className={cn(fieldClass, "bg-gray-50 dark:bg-white/5")}
            />
          ) : (
            <OptionMenu
              value={form.state}
              onChange={(state) => setForm((f) => ({ ...f, state }))}
              options={stateOptions}
              placeholder="Select state"
            />
          )}
        </Field>

        <Field
          label="Cities (optional)"
          htmlFor="cv-cities"
          error={errors.cities}
          hint="Separate with commas. Leave empty to cover the whole state."
        >
          <input
            id="cv-cities"
            value={form.cities}
            onChange={(e) => setForm((f) => ({ ...f, cities: e.target.value }))}
            placeholder="e.g. Ikeja, Lekki, Yaba"
            className={fieldClass}
          />
        </Field>

        <Field
          label="Price per km (₦)"
          htmlFor="cv-price"
          required
          error={errors.price}
        >
          <input
            id="cv-price"
            inputMode="decimal"
            value={form.price}
            onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            placeholder="150"
            className={fieldClass}
          />
        </Field>

        <Field
          label="Minimum charge (₦)"
          htmlFor="cv-min"
          required
          error={errors.minimum}
          hint="What you charge even for a very short trip."
        >
          <input
            id="cv-min"
            inputMode="decimal"
            value={form.minimum}
            onChange={(e) =>
              setForm((f) => ({ ...f, minimum: e.target.value }))
            }
            placeholder="2000"
            className={fieldClass}
          />
        </Field>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#ff5500] hover:bg-orange-600 disabled:opacity-60 px-4 py-2.5 text-sm font-extrabold text-white cursor-pointer"
        >
          {saving ? "Saving…" : editing ? "Save changes" : "Add area"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-gray-200 dark:border-white/10 px-4 py-2.5 text-sm font-bold text-ink hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export function LogisticsCoverageSection({
  areas,
  onChange,
}: {
  areas: CoverageArea[];
  onChange: (areas: CoverageArea[]) => void;
}) {
  const [mode, setMode] = useState<"idle" | "add" | { editId: string }>("idle");
  const [busyId, setBusyId] = useState<string | null>(null);

  const editing =
    typeof mode === "object"
      ? (areas.find((a) => a.id === mode.editId) ?? null)
      : null;

  async function toggle(area: CoverageArea) {
    setBusyId(area.id);
    try {
      const result = await updateCoverage(area.id, {
        isActive: !area.isActive,
      });
      onChange(result.areas);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Couldn't update that area.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function remove(area: CoverageArea) {
    if (!window.confirm(`Remove ${area.state} from your coverage?`)) return;
    setBusyId(area.id);
    try {
      const result = await removeCoverage(area.id);
      onChange(result.areas);
      if (editing?.id === area.id) setMode("idle");
      toast.success(`${area.state} removed.`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Couldn't remove that area.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-5 shadow-xs sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-ink">
            <MapPinIcon size={18} className="text-[#ff5500]" />
            Coverage areas
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-ink/60">
            The states you deliver in and what you charge there.
          </p>
        </div>
        {mode === "idle" && (
          <button
            type="button"
            onClick={() => setMode("add")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-orange-600 px-3.5 py-2 text-xs font-extrabold text-white cursor-pointer"
          >
            <PlusIcon size={14} />
            Add state
          </button>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {mode === "add" && (
          <CoverageForm
            areas={areas}
            editing={null}
            onCancel={() => setMode("idle")}
            onSaved={(next) => {
              onChange(next);
              setMode("idle");
            }}
          />
        )}

        {editing && (
          <CoverageForm
            key={editing.id}
            areas={areas}
            editing={editing}
            onCancel={() => setMode("idle")}
            onSaved={(next) => {
              onChange(next);
              setMode("idle");
            }}
          />
        )}

        {areas.length === 0 && mode === "idle" && (
          <p className="rounded-2xl border border-dashed border-gray-300 dark:border-white/15 px-4 py-8 text-center text-sm text-gray-500 dark:text-ink/60">
            You haven&apos;t added anywhere yet. Add the first state you deliver
            in.
          </p>
        )}

        {areas.map((area) => (
          <article
            key={area.id}
            className={cn(
              "flex flex-col gap-3 rounded-2xl border border-gray-200 dark:border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between",
              !area.isActive && "opacity-60",
            )}
          >
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-ink">{area.state}</p>
              <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-ink/60">
                {area.cities.length > 0
                  ? area.cities.join(", ")
                  : "Whole state"}
              </p>
              <p className="mt-1 text-xs font-semibold text-ink">
                {formatNaira(area.pricePerKmKobo)} per km ·{" "}
                {formatNaira(area.minimumChargeKobo)} minimum
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={area.isActive}
                aria-label={`${area.state} is ${area.isActive ? "active" : "paused"}`}
                disabled={busyId === area.id}
                onClick={() => toggle(area)}
                className={cn(
                  "relative h-6 w-11 rounded-full transition-colors disabled:opacity-60 cursor-pointer",
                  area.isActive
                    ? "bg-[#ff5500]"
                    : "bg-gray-300 dark:bg-white/20",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
                    area.isActive ? "left-[22px]" : "left-0.5",
                  )}
                />
              </button>
              <span className="w-12 text-[11px] font-bold text-gray-500 dark:text-ink/60">
                {area.isActive ? "Active" : "Paused"}
              </span>
              <button
                type="button"
                aria-label={`Edit ${area.state}`}
                onClick={() => setMode({ editId: area.id })}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-ink cursor-pointer"
              >
                <PencilIcon size={16} />
              </button>
              <button
                type="button"
                aria-label={`Remove ${area.state}`}
                disabled={busyId === area.id}
                onClick={() => remove(area)}
                className="rounded-lg p-2 text-gray-500 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 disabled:opacity-60 cursor-pointer"
              >
                <TrashIcon size={16} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
