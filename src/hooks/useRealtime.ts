"use client";

import { useEffect, useState } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { sharedWsClient, type HubWsClientMessage } from "@/lib/wsClient";

// Real-time data (2026-12-09). The server tells connected clients that a gig
// or an order changed; this refetches what is on screen. Only active queries
// refetch, so a signal for something nobody is looking at costs nothing.
//
// Used where being out of date costs real time or money: gig proposals,
// assignment, payment and payout state, and order progress. Feeds and
// everything else keep refreshing on focus.

function invalidateForEntity(
  queryClient: QueryClient,
  entity: "gig" | "order",
  entityId?: string,
) {
  if (entity === "gig") {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.opportunities.gigs,
    });
    if (entityId) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.opportunities.gigDetail(entityId),
      });
    }
    void queryClient.invalidateQueries({ queryKey: ["hub", "gigs"] });
    return;
  }
  void queryClient.invalidateQueries({ queryKey: queryKeys.cart.buyerOrders });
  void queryClient.invalidateQueries({ queryKey: ["vendor-orders"] });
}

let subscribers = 0;
let unsubscribe: (() => void) | null = null;

/**
 * Mount once per signed-in session. Several layouts mount it, so the socket
 * listener is shared and removed with the last one.
 */
export function useRealtimeEntitySync(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled) return;
    subscribers += 1;
    if (!unsubscribe) {
      unsubscribe = sharedWsClient.subscribe((msg: HubWsClientMessage) => {
        if (msg.type === "ENTITY_CHANGED" && msg.entity) {
          invalidateForEntity(queryClient, msg.entity, msg.entityId);
        }
      });
    }
    return () => {
      subscribers -= 1;
      if (subscribers === 0 && unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
    };
  }, [enabled, queryClient]);
}

/**
 * `refetchInterval` for a live screen: off while the socket is connected,
 * `fallbackMs` while it is not, so the screen still catches up where the
 * socket cannot run.
 */
export function useRealtimePollInterval(fallbackMs = 30_000): number | false {
  const [connected, setConnected] = useState(
    () => sharedWsClient.getStatus().isConnected,
  );

  useEffect(() => {
    return sharedWsClient.subscribeStatus((isConnected) => {
      setConnected(isConnected);
    });
  }, []);

  return connected ? false : fallbackMs;
}
