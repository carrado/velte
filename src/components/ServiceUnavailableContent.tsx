"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { ServerCrashIcon as ServerCrash } from "@/components/icons";
import { safeReturnPath } from "@/lib/serviceUnavailable";

// Shown whenever the session check answers 503 (see lib/serviceUnavailable.ts).
// "Try again" asks the session API directly: only a real answer (anything but
// 503) lets the visitor back into the app, so they never bounce between here
// and a page that can't load.
export function ServiceUnavailableContent() {
  const searchParams = useSearchParams();
  const returnTo = safeReturnPath(searchParams.get("from"));
  const [checking, setChecking] = useState(false);
  const [stillDown, setStillDown] = useState(false);

  async function retry() {
    if (checking) return;
    setChecking(true);
    setStillDown(false);
    try {
      const res = await fetch("/api/auth/session", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.status !== 503) {
        // Full navigation: starts the app fresh with a working session.
        window.location.replace(returnTo ?? "/chat");
        return;
      }
    } catch {
      /* unreachable counts as still down */
    }
    setStillDown(true);
    setChecking(false);
  }

  return (
    <main className="relative bg-canvas min-h-dvh flex items-center justify-center py-20 px-5 overflow-hidden">
      <div className="pointer-events-none absolute -top-16 -left-24 w-72 h-72 bg-orange-500/[0.08] rounded-full blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 -right-20 w-80 h-80 bg-orange-500/[0.07] rounded-full blur-3xl" />

      <div className="relative max-w-lg text-center">
        <span className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-orange-50 dark:bg-orange-950/40 text-orange-500">
          <ServerCrash size={40} />
        </span>

        <span className="inline-block text-xs font-semibold tracking-wider text-orange-600 bg-orange-50 border border-orange-100 rounded-full px-3 py-1 mb-5">
          ERROR 503
        </span>

        <h1 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight text-balance mb-3">
          We can&rsquo;t reach <span className="text-orange-500">Velte</span>{" "}
          right now.
        </h1>

        <p className="text-gray-500 text-[15px] leading-relaxed max-w-sm mx-auto mb-8">
          Something on our side is down, so we couldn&rsquo;t check your
          session. Your account and data are safe. Please try again in a moment.
        </p>

        {stillDown && (
          <p role="status" className="mb-4 text-sm font-medium text-red-500">
            Still unavailable. Give it a little longer and try again.
          </p>
        )}

        <button
          type="button"
          onClick={retry}
          disabled={checking}
          className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-lg shadow-orange-500/20 transition-colors cursor-pointer"
        >
          {checking ? "Checking…" : "Try again"}
        </button>
      </div>
    </main>
  );
}
