import { logisticsApi } from "@/lib/logistics-api-client";
import type {
  FirmBank,
  FirmPayoutAccount,
  JobList,
  JobTab,
  LogisticsJob,
  LogisticsOverview,
} from "@/types/logistics";

// The firm's delivery work: the board, one job, and the four things a firm
// does to a job. Same client as logisticsAccount.ts, for the same reason.

export function fetchOverview(): Promise<LogisticsOverview> {
  return logisticsApi.get<LogisticsOverview>("/api/logistics/overview");
}

export function fetchJobs(tab: JobTab, page = 1): Promise<JobList> {
  return logisticsApi.get<JobList>(
    `/api/logistics/jobs?tab=${tab}&page=${page}`,
  );
}

export async function fetchJob(id: string): Promise<LogisticsJob> {
  const { job } = await logisticsApi.get<{ job: LogisticsJob }>(
    `/api/logistics/jobs/${encodeURIComponent(id)}`,
  );
  return job;
}

async function act(
  id: string,
  action: "accept" | "decline" | "start" | "deliver",
  body?: unknown,
): Promise<LogisticsJob> {
  const { job } = await logisticsApi.post<{ job: LogisticsJob }>(
    `/api/logistics/jobs/${encodeURIComponent(id)}/${action}`,
    body,
  );
  return job;
}

export const acceptJob = (id: string) => act(id, "accept");
export const declineJob = (id: string, reason?: string) =>
  act(id, "decline", { reason });
export const startJob = (id: string) => act(id, "start");
/** `code` is the one the buyer reads out at the door. */
export const deliverJob = (id: string, code: string, note?: string) =>
  act(id, "deliver", { code, note });

// -- Payout account ---------------------------------------------------------

export async function fetchFirmBanks(): Promise<FirmBank[]> {
  const { banks } = await logisticsApi.get<{ banks: FirmBank[] }>(
    "/api/logistics/payout/banks",
  );
  return banks;
}

export async function fetchFirmPayout(): Promise<FirmPayoutAccount | null> {
  const { payout } = await logisticsApi.get<{
    payout: FirmPayoutAccount | null;
  }>("/api/logistics/payout");
  return payout;
}

export function resolveFirmAccount(input: {
  bankCode: string;
  accountNumber: string;
}): Promise<{ accountName: string }> {
  return logisticsApi.post("/api/logistics/payout/resolve", input);
}

export async function saveFirmPayout(input: {
  bankCode: string;
  accountNumber: string;
}): Promise<FirmPayoutAccount> {
  const { payout } = await logisticsApi.post<{ payout: FirmPayoutAccount }>(
    "/api/logistics/payout",
    input,
  );
  return payout;
}

export async function removeFirmPayout(): Promise<void> {
  await logisticsApi.del("/api/logistics/payout");
}
