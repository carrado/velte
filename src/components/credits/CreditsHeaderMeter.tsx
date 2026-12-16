"use client";

import { useCreditsModal } from "@/components/credits/CreditsModal";
import { useCredits } from "@/hooks/useCredits";
import { METER_EMPTY, METER_FILL } from "@/lib/creditMeter";

// Header-sized credit meter. Same fact as the panel donut: the arc is credits
// used, and the figure in the middle is credits left.

const SIZE = 36;
const STROKE = 3.5;
const RADIUS = (SIZE - STROKE) / 2 - 0.5;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CreditsHeaderMeter() {
  const { balance, used } = useCredits();
  const { open } = useCreditsModal();

  const known = balance !== null;
  const remaining = known ? Math.max(balance, 0) : 0;
  const spent = Math.max(used, 0);
  const total = remaining + spent;
  const fraction = total > 0 ? Math.min(spent / total, 1) : 0;
  const dash = CIRCUMFERENCE * fraction;

  return (
    <button
      type="button"
      onClick={open}
      title={
        known
          ? `${remaining} credits left, ${spent} of ${total} used`
          : "Reading your credit balance"
      }
      aria-label={
        known
          ? `${remaining} credits left, ${spent} of ${total} used. Open credits.`
          : "Reading your credit balance"
      }
      className="relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-gray-100 dark:hover:bg-white/10"
    >
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={METER_EMPTY}
          strokeWidth={STROKE}
        />
        {dash > 0 && (
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={METER_FILL}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
            className="transition-[stroke-dasharray] duration-500 ease-out"
          />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] leading-none font-bold tabular-nums text-ink">
        {known ? remaining : "—"}
      </span>
    </button>
  );
}
