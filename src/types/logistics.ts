export type LogisticsServiceId = "bike" | "car" | "van" | "others";

export type LogisticsIdType =
  | "nin"
  | "drivers_licence"
  | "passport"
  | "voters_card";

export interface LogisticsApplicationPayload {
  businessName: string;
  contactEmail: string;
  phone: string;
  coverageArea: string;
  services: LogisticsServiceId[];
  description?: string;
  // KYC — reviewed by Velte before a provider goes live.
  registrationNumber: string;
  businessAddress: string;
  directorName: string;
  idType: LogisticsIdType;
  idNumber: string;
  /** Present when the company arrived from an invitation email. */
  inviteToken?: string;
}

export interface LogisticsApplicationResult {
  id: string;
  status: "pending" | "approved" | "rejected";
}

// ── Buyer invites a company ────────────────────────────────────────────────

export interface CompanyInvitePayload {
  companyName: string;
  email: string;
}

export interface CompanyInviteResult {
  status:
    | "invited"
    | "already_invited"
    | "already_applied"
    | "already_onboarded";
}

export interface CompanyInviteDetails {
  companyName: string;
  email: string;
  status: "sent" | "submitted";
  expired: boolean;
  invitedBy: string | null;
}

// ── Buyer names a personal dispatch rider ──────────────────────────────────

export interface RiderSuggestPayload {
  name: string;
  phone: string;
  /** The listing being bought and the state it is going to. A personal rider is only allowed inside the vendor's state. */
  productId: string;
  state: string;
  productTitle?: string;
  vendorName?: string;
}

export interface RiderSuggestResult {
  /** "notified": the rider was texted. "already_notified": they were texted moments ago, so no second text. */
  status: "notified" | "already_notified";
  riderName: string;
}

// ── The logistics firm's own account ───────────────────────────────────────

export type FleetVehicleType = "bike" | "car" | "van" | "truck";

export interface LogisticsFirm {
  id: string;
  email: string;
  companyName: string;
  phoneNumber: string | null;
}

export interface LogisticsFleet {
  vehicles: number;
  drivers: number;
  types: FleetVehicleType[];
}

export interface LogisticsFirmProfile extends LogisticsFirm {
  fleet: LogisticsFleet;
  coverageCount: number;
}

export interface CoverageArea {
  id: string;
  state: string;
  cities: string[];
  /** Kobo. */
  pricePerKmKobo: number;
  /** Kobo. */
  minimumChargeKobo: number;
  isActive: boolean;
}

export interface CoverageList {
  areas: CoverageArea[];
  limit?: number;
}

export interface CoverageInput {
  state: string;
  cities: string[];
  pricePerKmKobo: number;
  minimumChargeKobo: number;
}

export interface SetupDetails {
  companyName: string;
  email: string;
}

// -- Who may carry this order -----------------------------------------------

export interface DeliveryCheck {
  vendorState: string | null;
  /** True until the buyer has said which state the order is going to. */
  needsState: boolean;
  sameState: boolean;
  /** A personal rider is allowed (same state and not too far). */
  personalRider: boolean;
  /** Collecting in person is allowed (same state). */
  pickup: boolean;
  /** Why not, in words the buyer can act on. */
  reason: string | null;
}

// -- Delivery jobs (the firm's side) ----------------------------------------

export type JobStatus =
  | "offered"
  | "accepted"
  | "picked_up"
  | "in_transit"
  | "delivered"
  | "completed"
  | "declined"
  | "expired"
  | "cancelled";

export type JobTab = "offers" | "active" | "history";

export type JobPayoutStatus =
  | "pending"
  | "awaiting_account"
  | "releasing"
  | "paid"
  | "failed"
  | "withheld";

export interface JobItem {
  name: string;
  quantity: number;
}

export interface JobEvent {
  type: string;
  at: string;
  note: string | null;
}

export interface LogisticsJob {
  id: string;
  orderId: string;
  /** Short reference shown to everyone, e.g. "VLT-4F2A91". */
  ref: string;
  status: JobStatus;
  active: boolean;
  /** Kobo � what the firm earns. */
  feeKobo: number;
  route: {
    fromState: string | null;
    toState: string | null;
    distanceKm: number | null;
    estimated: boolean;
  };
  items: JobItem[];
  pickup: {
    vendorName: string | null;
    state: string | null;
    area: string | null;
    /** Withheld until the firm accepts. */
    address: string | null;
    phone: string | null;
  };
  dropoff: {
    state: string | null;
    /** Withheld until the firm accepts. */
    name: string | null;
    phone: string | null;
    address: string | null;
  };
  offerExpiresAt: string | null;
  acceptedAt: string | null;
  pickedUpAt: string | null;
  inTransitAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  declinedAt: string | null;
  declineReason: string | null;
  createdAt: string;
  stage: {
    /** Accepted by the firm, the vendor hasn't accepted the order yet. */
    awaitingVendor: boolean;
    /** Both accepted: the firm can go and collect. */
    readyForPickup: boolean;
  };
  /** What the firm tells the vendor at the counter. Null once handed over. */
  pickupPin: string | null;
  codeLockedUntil: string | null;
  events: JobEvent[];
  payout: { status: JobPayoutStatus; paidAt: string | null };
}

export interface JobCounts {
  offers: number;
  active: number;
  history: number;
}

export interface JobList {
  jobs: LogisticsJob[];
  counts: JobCounts;
  pagination: { page: number; total: number; totalPages: number };
}

export interface LogisticsOverview {
  counts: { offers: number; active: number; completed: number };
  earnings: {
    paidKobo: number;
    pendingKobo: number;
    inProgressKobo: number;
  };
  /** Percent, or null before the firm has answered any offer. */
  acceptanceRate: number | null;
  hasPayoutAccount: boolean;
  queue: LogisticsJob[];
}

export interface FirmPayoutAccount {
  bankCode: string;
  bankName: string;
  accountNumberMasked: string;
  accountName: string;
  verifiedAt: string;
}

export interface FirmBank {
  code: string;
  name: string;
}

// -- Choosing a Velte delivery company (the buyer's side) --------------------

export interface DeliveryOption {
  firmId: string;
  companyName: string;
  /** Kobo, for this journey. */
  feeKobo: number;
  distanceKm: number | null;
  /** True until the buyer's address has been located. */
  estimated: boolean;
  vehicleTypes: FleetVehicleType[];
}

export interface DeliveryOptions {
  options: DeliveryOption[];
  /** Why there are none, in words the buyer can act on. */
  reason: string | null;
}

export interface ReassignOptions {
  options: DeliveryOption[];
  /** What the buyer already paid for delivery; a replacement can't cost more. */
  paidFeeKobo: number;
}
