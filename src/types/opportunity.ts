export type GigWorkMode = "remote" | "on-site" | "hybrid";

/** A proposal question the vendor can turn on. The instruction is what the buyer is asked to provide. */
export interface GigProposalAsk {
  enabled: boolean;
  instruction: string;
}

export interface GigPortfolioAsk extends GigProposalAsk {
  /** How the buyer shows past work once this question is on. */
  format?: "link" | "image";
  /** How many photos a proposal must include when format is "image" (1-10).
   *  Fewer is rejected. Absent on gigs made before the setting existed;
   *  treat as the default. */
  maxImages?: number;
}

export interface GigProposalAsks {
  experience?: GigProposalAsk;
  portfolio?: GigPortfolioAsk;
}

/** How the vendor wants the finished work shown. A completion note is always
 *  required and is not stored here. Absent on gigs posted before this choice. */
export interface GigProofAsks {
  photos?: {
    enabled: boolean;
    /** How many photos the proof must include when enabled (1-10). */
    maxImages?: number;
  };
  link?: {
    enabled: boolean;
  };
}

export type PostedGigStatus =
  | "unfunded"
  | "open"
  | "assigned"
  | "submitted"
  | "completed"
  | "cancelled";

export type GigApplicationStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "submitted"
  | "completed";

export interface PostedGigApplication {
  id: string;
  buyerId: string;
  buyerName: string;
  buyerAvatar: string | null;
  pitch: string;
  proposedDuration: string;
  contactPhone?: string | null;
  experience?: string;
  approach?: string;
  portfolioLinks?: string[];
  portfolioImages?: string[];
  startWhen?: string;
  canAttend?: boolean | null;
  status: GigApplicationStatus;
  submissionProof?: {
    notes?: string;
    photos?: string[];
    links?: string[];
    submittedAt?: string | null;
  } | null;
  proofRejection?: {
    reason: string;
    rejectedAt?: string | null;
  } | null;
  createdAt: string;
}

export interface PostedGig {
  id: string;
  title: string;
  description: string;
  category: string;
  workMode: GigWorkMode;
  location: string;
  rewardType: "instant" | "milestone";
  rewardKobo: number;
  milestones?: Array<{
    title: string;
    amountKobo: number;
    completed?: boolean;
  }>;
  requiredSkills?: string[];
  proposalAsks?: GigProposalAsks;
  proofAsks?: GigProofAsks | null;
  deadline?: string | null;
  status: PostedGigStatus;
  applicantCount: number;
  createdAt: string;
  applications: PostedGigApplication[];
}

export type JobEmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "internship";

export interface JobPosting {
  id: string;
  title: string;
  description: string;
  employmentType: JobEmploymentType;
  workMode: GigWorkMode;
  location: string;
  salaryMinKobo: number | null;
  salaryMaxKobo: number | null;
  salaryPeriod: "month" | "year";
  salaryNegotiable: boolean;
  /** Omitted by the API once the job is closed. */
  applicationEmail?: string;
  deadline?: string | null;
  status: "open" | "closed";
  createdAt: string;
  business?: {
    name: string;
    handle: string | null;
    avatar: string | null;
  };
}

export interface CreateJobPayload {
  title: string;
  description: string;
  employmentType: JobEmploymentType;
  workMode: GigWorkMode;
  location: string;
  salaryMinKobo: number | null;
  salaryMaxKobo: number | null;
  salaryPeriod: "month" | "year";
  salaryNegotiable: boolean;
  applicationEmail: string;
  deadline: string | null;
}
