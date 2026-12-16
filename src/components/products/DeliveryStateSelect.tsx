"use client";

import { NIGERIA_STATES } from "@/lib/states";
import { cn } from "@/lib/utils";

/** Which state is the order going to? Shared by the product page and the cart
 *  so the rider / pickup rules are judged against the same answer. */
export function DeliveryStateSelect({
  value,
  onChange,
  id,
  className,
}: {
  value: string;
  onChange: (state: string) => void;
  id?: string;
  className?: string;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "w-full h-10 rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3 text-xs text-ink focus:outline-none focus:border-orange-500 cursor-pointer",
        className,
      )}
    >
      <option value="">Select state</option>
      {NIGERIA_STATES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}
