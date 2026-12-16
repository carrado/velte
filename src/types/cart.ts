export interface CartLineOption {
  group: string;
  option: string;
}

export interface CartLine {
  productId: string;
  vendorId: string;
  vendorName: string;
  name: string;
  imageUrl: string | null;
  /** Listed unit price in naira. */
  unitPrice: number;
  quantity: number;
  options?: CartLineOption[];
}

export interface CartMissingOption {
  groupId: string;
  name: string;
  required: boolean;
  multiSelect: boolean;
  options: { optionId: string; name: string; additionalPrice: number }[];
}

export type CartAddOutcome =
  | {
      status: "ok";
      line: CartLine;
    }
  | {
      status: "needs_signin";
      productId: string;
      quantity: number;
      name: string;
      vendorId: string;
      vendorName: string;
      imageUrl: string | null;
      unitPrice: number | null;
    }
  | {
      status: "needs_options";
      productId: string;
      quantity: number;
      name: string;
      vendorId: string;
      vendorName: string;
      imageUrl: string | null;
      unitPrice: number;
      missing: CartMissingOption[];
    }
  | {
      status: "vendor_mismatch";
      currentVendorName: string;
      line: CartLine;
    }
  | { status: "ineligible"; reason: string }
  | { status: "not_shown"; reason: string }
  | { status: "external"; reason: string };

export interface CartQuoteItem {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitPriceKobo: number;
  quantity: number;
  lineTotalKobo: number;
}

export interface CartQuote {
  vendorId: string;
  items: CartQuoteItem[];
  subtotalKobo: number;
  commissionKobo: number;
  paystackFeeKobo: number;
  serviceFeeKobo: number;
  totalKobo: number;
  /** What the chosen Velte delivery company charges (already inside the
   *  total, with its share of the payment fee in `serviceFeeKobo`). */
  deliveryFeeKobo?: number;
  delivery?: QuoteDelivery | null;
}

/** The Velte delivery company a quote was priced for. */
export interface QuoteDelivery {
  firmId: string;
  companyName: string;
  feeKobo: number;
  distanceKm: number | null;
  /** True until the buyer's address has been located. */
  estimated: boolean;
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "accepted"
  | "dispatched"
  | "delivered"
  | "received"
  | "disputed"
  | "confirmed"
  | "cancelled"
  | "refunded";

export type OrderSettlement =
  | "none"
  | "escrowed"
  | "frozen"
  | "releasing"
  | "released"
  | "refunding"
  | "refunded"
  | "failed";

export interface OrderItem {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitPriceKobo: number;
  quantity: number;
  lineTotalKobo: number;
}

export interface OrderFulfillment {
  name: string;
  phone: string;
  /** Null for an in-person pickup — nothing is delivered. */
  address: string | null;
  /** The state the order is going to. */
  state?: string | null;
}

/** How the buyer is getting the order when it is not the vendor delivering:
 *  a logistics company, a personal rider, or "self" — collecting it in person. */
export type ByolKind = "company" | "personal" | "self";

/** The buyer's own courier (BYOL), chosen before checkout. */
export interface ByolCourier {
  courierKind: ByolKind;
  courierName: string;
  /** A personal rider's number. Required for a rider. */
  courierPhone?: string | null;
  /** The email a company was invited on. */
  courierEmail?: string | null;
  /** Set when the buyer picked a Velte delivery company: the order then gets a
   *  tracked delivery job instead of a pickup PIN for the buyer to hand over. */
  logisticsFirmId?: string | null;
}

/** What an order shows of its BYOL courier. No phone: the vendor needs to
 *  know who is coming, not to have a number to ring. */
export interface OrderByol {
  courierKind: ByolKind;
  courierName: string;
  /** A vetted Velte logistics company carrying it as a tracked job. */
  velteFirm?: boolean;
}

export interface CartOrder {
  id: string;
  buyerId: string;
  vendorId: string;
  vendorName: string | null;
  storeHandle: string | null;
  items: OrderItem[];
  subtotalKobo: number;
  commissionKobo: number;
  paystackFeeKobo: number;
  serviceFeeKobo: number;
  totalKobo: number;
  status: OrderStatus;
  settlement?: OrderSettlement;
  paystackReference: string;
  paidAt: string | null;
  acceptedAt?: string | null;
  dispatchedAt?: string | null;
  deliveredAt?: string | null;
  confirmBy?: string | null;
  receivedAt?: string | null;
  confirmedAt: string | null;
  /** Set when the buyer chose their own courier for this order. */
  byol?: OrderByol | null;
  /** What the Velte delivery company charged, in kobo. */
  deliveryFeeKobo?: number;
  /** Where the Velte delivery company's job stands. */
  delivery?: OrderDelivery | null;
  /** When the vendor handed the goods to the buyer's courier (PIN verified). */
  handoverVerifiedAt?: string | null;
  /** The 6-digit pickup PIN. BUYER'S responses only, and only while there is
   *  still a handover to make — vendors never receive it. */
  pickupPin?: string | null;
  /** Where to collect an in-person pickup. BUYER only, and only once the
   *  vendor has accepted. */
  pickupPoint?: PickupPoint | null;
  createdAt: string;
  fulfillment: OrderFulfillment | null;
  /** Buyer already left a vendor review for this order. */
  vendorReviewed?: boolean;
  /** Product ids on this order that already have a product review. */
  productReviewedIds?: string[];
}

export interface CartCheckoutResult {
  authorizationUrl: string;
  reference: string;
  order: CartOrder;
}

export interface PickupPoint {
  address: string | null;
  area: string | null;
  state: string | null;
  phone: string | null;
}

export type DeliveryJobStatus =
  | "offered"
  | "accepted"
  | "picked_up"
  | "in_transit"
  | "delivered"
  | "completed"
  | "declined"
  | "expired"
  | "cancelled";

/** The buyer's view of a Velte delivery company's job for an order. */
export interface OrderDelivery {
  status: DeliveryJobStatus;
  firmName: string;
  feeKobo: number;
  /** The company declined or let the offer lapse: the buyer must pick another. */
  needsNewFirm: boolean;
  lastOutcome: DeliveryJobStatus | null;
  offerExpiresAt: string | null;
  acceptedAt: string | null;
  pickedUpAt: string | null;
  inTransitAt: string | null;
  deliveredAt: string | null;
  /** The 6-digit code to read out at the door, only while it is on the way. */
  deliveryCode: string | null;
}
