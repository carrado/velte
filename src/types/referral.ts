export type ReferralStatus = "pending" | "credited";

export interface ReferralStats {
  totalReferred: number;
  pending: number;
  credited: number;
  totalEarnedKobo: number;
}

export interface ReferralListItem {
  id: string;
  refereeName: string;
  status: ReferralStatus;
  bonusKobo: number;
  createdAt: string;
  creditedAt: string | null;
}

export interface MyReferrals {
  code: string;
  stats: ReferralStats;
  referrals: ReferralListItem[];
}

/** Buyer referral programme — credits, not wallet naira. */
export interface BuyerReferralStats {
  totalReferred: number;
  credited: number;
  remaining: number;
  totalEarnedCredits: number;
}

export interface BuyerReferralListItem {
  id: string;
  refereeName: string;
  avatar: string | null;
  status: "credited";
  bonusCredits: number;
  createdAt: string;
  creditedAt: string | null;
}

export interface MyBuyerReferrals {
  code: string;
  creditsPerReferral: number;
  maxReferrals: number;
  stats: BuyerReferralStats;
  referrals: BuyerReferralListItem[];
}
