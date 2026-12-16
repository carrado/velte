"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import { NIGERIA_STATES } from "@/lib/states";
import { cn } from "@/lib/utils";

// Small form pieces shared by the logistics company form and the public rider
// confirmation page, so both look and behave the same.

export const fieldClass =
  "w-full rounded-xl border border-gray-200 dark:border-white/10 bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-gray-400 outline-none transition-colors focus:border-[#ff5500] focus:ring-2 focus:ring-orange-500/20 disabled:opacity-70 disabled:cursor-not-allowed";

export function Field({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-bold text-ink"
      >
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="mt-1 text-[11px] text-gray-500 dark:text-ink/60">
          {hint}
        </p>
      )}
      {error && (
        <p className="mt-1 text-[11px] font-medium text-red-500">{error}</p>
      )}
    </div>
  );
}

/** A custom menu over `options` (a native select can't be styled to match). */
export function OptionMenu<T extends string>({
  value,
  onChange,
  options,
  placeholder,
  label = (v) => v,
}: {
  value: T | "";
  onChange: (value: T) => void;
  options: readonly T[];
  placeholder: string;
  label?: (value: T) => string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          fieldClass,
          "flex items-center justify-between gap-2 text-left cursor-pointer",
          !value && "text-gray-400",
        )}
      >
        <span className="truncate">{value ? label(value) : placeholder}</span>
        <ChevronDownIcon
          size={14}
          className={cn(
            "shrink-0 text-gray-400 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-gray-200 dark:border-white/10 bg-surface p-1 shadow-xl"
        >
          {options.map((option) => (
            <button
              key={option}
              type="button"
              role="menuitem"
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm cursor-pointer transition-colors",
                option === value
                  ? "bg-orange-50 dark:bg-orange-950/40 font-bold text-[#ff5500]"
                  : "text-ink hover:bg-gray-100 dark:hover:bg-white/5",
              )}
            >
              <span>{label(option)}</span>
              {option === value && <CheckIcon size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function StateMenu({
  value,
  onChange,
  placeholder = "Select state",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <OptionMenu
      value={value}
      onChange={onChange}
      options={NIGERIA_STATES as readonly string[]}
      placeholder={placeholder}
    />
  );
}
