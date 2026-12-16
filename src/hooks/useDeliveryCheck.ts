"use client";

import { useQuery } from "@tanstack/react-query";

import { checkDelivery } from "@/services/logistics";
import type { DeliveryCheck } from "@/types/logistics";

/** May this buyer use their own rider, or collect in person, for this
 *  listing and destination state? Disabled until a state is chosen. */
export function useDeliveryCheck(productId: string | null, state: string) {
  const query = useQuery<DeliveryCheck>({
    queryKey: ["delivery-check", productId, state],
    queryFn: () => checkDelivery(productId as string, state),
    enabled: Boolean(productId && state),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return {
    check: state ? (query.data ?? null) : null,
    loading: query.isFetching,
  };
}
