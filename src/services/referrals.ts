import { api } from "@/lib/api-client";
import type { MyBuyerReferrals, MyReferrals } from "@/types/referral";

export function fetchMyReferrals(): Promise<MyReferrals> {
  return api.get<MyReferrals>("/api/referrals");
}

export function fetchMyBuyerReferrals(): Promise<MyBuyerReferrals> {
  return api.get<MyBuyerReferrals>("/api/buyer-auth/referrals");
}
