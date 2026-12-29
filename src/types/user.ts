import type { PayoutAccount } from "./payout";

export interface UserCompany {
  name?: string;
  location?: string;
  services?: string[];
  phone?: string;
  state?: string;
}

export interface UserPreferences {
  defaultCurrency?: string;
}

export interface UserLocation {
  lat: number;
  lng: number;
}

export interface User {
  id: string;
  /** The viewer's currently selected role on their account (buyer/vendor/
   *  provider/employer/seeker). Drives which UI shell/pages render. */
  activeRole?: string;
  name: string;
  email: string;
  country: string;
  username: string;
  phone?: string;
  avatar?: string;
  businessName?: string;
  address?: string;
  services?: string[];
  company?: UserCompany;
  preferences?: UserPreferences;
  area?: string;
  state?: string;
  location?: UserLocation | null;
  /** When area/state/location was last changed — drives the address-change cooldown. */
  addressChangedAt?: string | null;
  /** The vendor's operating sectors (taxonomy slugs, e.g. "phones_accessories")
   * — chosen at signup, up to 5, editable later from the Store editor. Drives
   * listing shape per-listing (see SectorLeaf.classification), not one frozen
   * account-wide type. */
  sectors: string[];
  description?: string;
  /** One-way server flag — starts `true` for every new account, flips to
   * `false` the first time the onboarding tour is skipped or finished.
   * Never set back to `true` client-side (the backend's PATCH /users/:id
   * only accepts the false transition). */
  onboarding?: boolean;
  tier?: string;
  /** The saved payout account, masked, as carried by the session payload.
   *  `null` = checked, none on file. `undefined` = not known (a response that
   *  did not carry it), which must never be read as "none". */
  payout?: PayoutAccount | null;
  subscription?: {
    plan?: string;
    status?: string;
    interval?: string;
    currentPeriodEnd?: string | Date;
    trialEndsAt?: string | Date | null;
  } | null;
}
