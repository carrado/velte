"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { fieldClass } from "@/components/logistics/formParts";
import { cn } from "@/lib/utils";

// The centred card shared by the logistics sign-in and first-time setup pages,
// so a company sees the same screen whether it is returning or has just
// followed the link in its approval email.
export function LogisticsAuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <img
          src="/velte_v.png"
          alt="Velte"
          className="mx-auto mb-5 h-10 w-auto select-none"
        />
        <section className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface p-6 shadow-xs sm:p-8">
          <h1 className="text-xl font-extrabold tracking-tight text-ink">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-ink/70">
              {subtitle}
            </p>
          )}
          <div className="mt-6">{children}</div>
        </section>
        {footer && (
          <p className="mt-4 text-center text-xs leading-relaxed text-gray-500 dark:text-ink/60">
            {footer}
          </p>
        )}
      </div>
    </main>
  );
}

export function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete: "current-password" | "new-password";
  invalid?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={shown ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        className={cn(fieldClass, "pr-11", invalid && "border-red-400")}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-400 hover:text-ink cursor-pointer"
      >
        {shown ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
      </button>
    </div>
  );
}

export const primaryButtonClass =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff5500] hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed px-5 py-3 text-sm font-extrabold text-white shadow-md transition-all active:scale-[0.98] cursor-pointer";
