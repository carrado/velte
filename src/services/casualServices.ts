import { buyerApi } from "@/lib/buyer-api-client";
import type {
  CasualServiceInput,
  CasualServiceList,
} from "@/types/casualService";

export function fetchMyCasualServices(): Promise<CasualServiceList> {
  return buyerApi.get<CasualServiceList>("/api/buyer-services");
}

export function createCasualService(
  input: CasualServiceInput,
): Promise<CasualServiceList> {
  return buyerApi.post<CasualServiceList>("/api/buyer-services", input);
}

export function updateCasualService(
  id: string,
  input: Partial<CasualServiceInput>,
): Promise<CasualServiceList> {
  return buyerApi.patch<CasualServiceList>(`/api/buyer-services/${id}`, input);
}

export function deleteCasualService(id: string): Promise<CasualServiceList> {
  return buyerApi.del<CasualServiceList>(`/api/buyer-services/${id}`);
}
