import { logisticsApi } from "@/lib/logistics-api-client";
import type {
  CoverageArea,
  CoverageInput,
  CoverageList,
  LogisticsFirm,
  LogisticsFirmProfile,
  LogisticsFleet,
  SetupDetails,
} from "@/types/logistics";

// The signed-in logistics firm's own calls. Uses logisticsApi, never `api`:
// see lib/logistics-api-client.ts for why a firm's 401 must stay away from
// the vendor session.

export async function getSetupDetails(token: string): Promise<SetupDetails> {
  const { setup } = await logisticsApi.get<{ setup: SetupDetails }>(
    `/api/logistics-auth/setup/${encodeURIComponent(token)}`,
  );
  return setup;
}

/** Spends the one-time link: sets the password and signs the firm in. */
export async function completeSetup(
  token: string,
  password: string,
): Promise<LogisticsFirm> {
  const { firm } = await logisticsApi.post<{ firm: LogisticsFirm }>(
    "/api/logistics-auth/setup",
    { token, password },
  );
  return firm;
}

export async function loginLogisticsFirm(
  email: string,
  password: string,
): Promise<LogisticsFirm> {
  const { firm } = await logisticsApi.post<{ firm: LogisticsFirm }>(
    "/api/logistics-auth/login",
    { email, password },
  );
  return firm;
}

export async function logoutLogisticsFirm(): Promise<void> {
  await logisticsApi.post("/api/logistics-auth/logout");
}

export async function fetchLogisticsFirm(): Promise<LogisticsFirmProfile> {
  const { firm } = await logisticsApi.get<{ firm: LogisticsFirmProfile }>(
    "/api/logistics-auth/me",
  );
  return firm;
}

export function fetchCoverage(): Promise<CoverageList> {
  return logisticsApi.get<CoverageList>("/api/logistics/coverage");
}

export function addCoverage(
  input: CoverageInput,
): Promise<CoverageList & { area: CoverageArea }> {
  return logisticsApi.post("/api/logistics/coverage", input);
}

export function updateCoverage(
  id: string,
  patch: Partial<Omit<CoverageInput, "state">> & { isActive?: boolean },
): Promise<CoverageList & { area: CoverageArea }> {
  return logisticsApi.patch(
    `/api/logistics/coverage/${encodeURIComponent(id)}`,
    patch,
  );
}

export function removeCoverage(id: string): Promise<CoverageList> {
  return logisticsApi.del<CoverageList>(
    `/api/logistics/coverage/${encodeURIComponent(id)}`,
  );
}

export async function updateFleet(
  patch: Partial<LogisticsFleet>,
): Promise<LogisticsFleet> {
  const { fleet } = await logisticsApi.patch<{ fleet: LogisticsFleet }>(
    "/api/logistics/fleet",
    patch,
  );
  return fleet;
}
