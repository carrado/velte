export const CASUAL_SERVICE_CATEGORIES = [
  "home_services",
  "beauty",
  "tech",
  "tutoring",
  "auto",
] as const;

export type CasualServiceCategory = (typeof CASUAL_SERVICE_CATEGORIES)[number];

export type CasualContactPreference = "whatsapp" | "email" | "phone";

export interface CasualService {
  id: string;
  title: string;
  description: string;
  category: CasualServiceCategory;
  priceRange: string | null;
  location: string | null;
  contactPreference: CasualContactPreference;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CasualServiceList {
  services: CasualService[];
  limit: number;
  remaining: number;
}

export interface CasualServiceInput {
  title: string;
  description: string;
  category: CasualServiceCategory;
  priceRange?: string;
  location?: string;
  contactPreference?: CasualContactPreference;
  isActive?: boolean;
}

/** A casual service as it appears in search. Not a store and not a product. */
export interface CasualServiceMatch {
  id: string;
  title: string;
  description: string;
  category: CasualServiceCategory;
  priceRange: string | null;
  location: string | null;
  contactPreference: CasualContactPreference;
  providerId: string;
  providerName: string;
  providerType: "individual";
  badge: "Individual";
  phone: string | null;
  email: string | null;
}

export const CASUAL_SERVICE_CATEGORY_LABELS: Record<
  CasualServiceCategory,
  string
> = {
  home_services: "Home services",
  beauty: "Beauty & personal care",
  tech: "Tech services",
  tutoring: "Tutoring",
  auto: "Auto services",
};
