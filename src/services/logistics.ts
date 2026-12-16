import { api } from "@/lib/api-client";
import type {
  CompanyInviteDetails,
  CompanyInvitePayload,
  CompanyInviteResult,
  DeliveryCheck,
  DeliveryOptions,
  LogisticsApplicationPayload,
  LogisticsApplicationResult,
  RiderSuggestPayload,
  RiderSuggestResult,
} from "@/types/logistics";

export async function submitLogisticsApplication(
  payload: LogisticsApplicationPayload,
): Promise<LogisticsApplicationResult> {
  const { application } = await api.post<{
    application: LogisticsApplicationResult;
  }>("/api/logistics-providers", payload);
  return application;
}

/** A buyer suggests a company: only a name and an email, the company does the KYC. */
export async function inviteLogisticsCompany(
  payload: CompanyInvitePayload,
): Promise<CompanyInviteResult> {
  const { invite } = await api.post<{ invite: CompanyInviteResult }>(
    "/api/logistics-providers/company-invites",
    payload,
  );
  return invite;
}

/** Public — the page a company lands on from its invitation email. */
export async function getCompanyInvite(
  token: string,
): Promise<CompanyInviteDetails> {
  const { invite } = await api.get<{ invite: CompanyInviteDetails }>(
    `/api/logistics-providers/company-invites/${encodeURIComponent(token)}`,
  );
  return invite;
}

/** Public — may this buyer use their own rider, or collect in person? */
export async function checkDelivery(
  productId: string,
  state: string,
): Promise<DeliveryCheck> {
  const { check } = await api.post<{ check: DeliveryCheck }>(
    "/api/logistics-providers/delivery-check",
    { productId, state },
  );
  return check;
}

/** A buyer names a personal rider; the rider is texted that they were chosen. */
export async function suggestRider(
  payload: RiderSuggestPayload,
): Promise<RiderSuggestResult> {
  const { rider } = await api.post<{ rider: RiderSuggestResult }>(
    "/api/logistics-providers/riders/suggest",
    payload,
  );
  return rider;
}

/** The Velte delivery companies that can carry this vendor's goods to a state,
 *  cheapest first. With an address the prices are exact; without, estimates. */
export async function quoteDelivery(payload: {
  vendorId: string;
  state: string;
  address?: string | null;
}): Promise<DeliveryOptions> {
  return api.post<DeliveryOptions>("/api/delivery/quote", payload);
}
