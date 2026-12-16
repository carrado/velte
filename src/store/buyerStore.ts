import { create } from "zustand";
import { exhaustGuestCredits } from "@/lib/guestCredits";
import { markSessionSettled, resetSessionSync } from "@/lib/sessionSync";
import type { Buyer } from "@/types/buyer";

export type { Buyer };

// Mirrors userStore.ts's shape exactly — kept deliberately this simple per
// spec §39/§63.3 ("do not build a complicated profile"). Not persisted
// (same as userStore.ts) — the buyer_auth_token httpOnly cookie is the real
// session; this is just an in-memory convenience so pages don't all have to
// independently fetch /api/buyer-auth/me.
interface BuyerStore {
  buyer: Buyer | null;
  setBuyer: (buyer: Buyer | null) => void;
  /** Update the saved payout account after the buyer saves one. */
  setBuyerPayout: (payout: Buyer["payout"]) => void;
  clearBuyer: () => void;
}

export const useBuyerStore = create<BuyerStore>()((set) => ({
  buyer: null,
  setBuyer: (buyer) => {
    // Same reason as userStore.setUser: sign-in responses do not carry
    // `payout`, and a known account must not vanish because of that.
    set((state) => ({
      buyer:
        buyer &&
        buyer.payout === undefined &&
        state.buyer?.id === buyer.id &&
        state.buyer.payout !== undefined
          ? { ...buyer, payout: state.buyer.payout }
          : buyer,
    }));
    if (buyer) {
      exhaustGuestCredits();
      markSessionSettled();
    }
  },
  setBuyerPayout: (payout) =>
    set((state) => ({
      buyer: state.buyer ? { ...state.buyer, payout } : null,
    })),
  clearBuyer: () => {
    resetSessionSync();
    set({ buyer: null });
  },
}));
