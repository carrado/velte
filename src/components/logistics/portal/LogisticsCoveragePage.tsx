"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { LogisticsCoverageSection } from "@/components/logistics/LogisticsCoverageSection";
import { LogisticsFleetSection } from "@/components/logistics/LogisticsFleetSection";
import {
  firmKeys,
  PageHeader,
  useLogisticsPortal,
} from "@/components/logistics/portal/LogisticsShell";
import { fetchCoverage } from "@/services/logisticsAccount";
import type {
  CoverageArea,
  LogisticsFirmProfile,
  LogisticsFleet,
} from "@/types/logistics";

// Where the firm delivers, what it charges, and what it delivers with. The
// prices set here are exactly what a buyer is quoted at checkout.
export function LogisticsCoveragePage() {
  const { firm } = useLogisticsPortal();
  const queryClient = useQueryClient();

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: firmKeys.coverage,
    queryFn: fetchCoverage,
  });

  const setAreas = (areas: CoverageArea[]) => {
    queryClient.setQueryData(firmKeys.coverage, { ...data, areas });
    queryClient.setQueryData<LogisticsFirmProfile>(firmKeys.firm, (f) =>
      f ? { ...f, coverageCount: areas.length } : f,
    );
  };

  const setFleet = (fleet: LogisticsFleet) =>
    queryClient.setQueryData<LogisticsFirmProfile>(firmKeys.firm, (f) =>
      f ? { ...f, fleet } : f,
    );

  return (
    <>
      <PageHeader
        title="Coverage & fleet"
        description="Buyers are quoted from these prices: the higher of your minimum charge and your per-kilometre rate for the route. A job only reaches you if you cover the pickup state, and the drop-off state when it crosses a border."
      />

      <div className="space-y-5">
        {isPending ? (
          <div className="h-56 animate-pulse rounded-3xl border border-gray-200 dark:border-white/10 bg-surface" />
        ) : isError ? (
          <div className="rounded-3xl border border-dashed border-gray-300 dark:border-white/15 bg-surface px-6 py-12 text-center">
            <p className="text-sm font-bold text-ink">
              We couldn&apos;t load your coverage.
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-2 text-sm font-bold text-[#ff5500] hover:underline cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : (
          <LogisticsCoverageSection areas={data.areas} onChange={setAreas} />
        )}

        <LogisticsFleetSection
          key={`${firm.fleet.vehicles}-${firm.fleet.drivers}-${firm.fleet.types.join(",")}`}
          fleet={firm.fleet}
          onChange={setFleet}
        />
      </div>
    </>
  );
}
