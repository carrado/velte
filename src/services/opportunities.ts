import { ApiError } from "@/lib/api-client";
import type {
  CreateJobPayload,
  JobPosting,
  PostedGig,
} from "@/types/opportunity";

async function readError(res: Response, fallback: string) {
  const body = await res.json().catch(() => null);
  const message =
    body && typeof body.error === "string" && body.error.trim()
      ? body.error
      : fallback;
  throw new ApiError(res.status, message);
}

export async function fetchPostedGigs(): Promise<PostedGig[]> {
  const res = await fetch("/api/hub/gigs/posted");
  if (!res.ok) await readError(res, "Could not load your gigs.");
  const json = await res.json();
  const raw = json?.data?.gigs ?? json?.data ?? json?.gigs ?? json;
  return Array.isArray(raw) ? raw : [];
}

export async function fetchGigDetails(id: string): Promise<PostedGig> {
  const res = await fetch(`/api/hub/gigs/${id}`);
  if (!res.ok) await readError(res, "Could not load gig details.");
  const json = await res.json();
  return json?.data ?? json;
}

export async function assignGigApplicant(
  gigId: string,
  applicationId: string,
): Promise<void> {
  const res = await fetch(`/api/hub/gigs/${gigId}/assign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ applicationId }),
  });
  if (!res.ok) await readError(res, "Could not assign this applicant.");
}

export async function declineGigProof(
  gigId: string,
  reason: string,
  reopen: boolean,
): Promise<string> {
  const res = await fetch(`/api/hub/gigs/${gigId}/decline-proof`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason, reopen }),
  });
  if (!res.ok) await readError(res, "Could not cancel this proof.");
  const json = await res.json().catch(() => null);
  return json?.data?.message || "Proof cancelled.";
}

export async function approveGigWork(gigId: string): Promise<string> {
  const res = await fetch(`/api/hub/gigs/${gigId}/approve`, { method: "POST" });
  if (!res.ok) await readError(res, "Could not approve this work.");
  const json = await res.json().catch(() => null);
  return (
    json?.data?.message ||
    "Work approved. The payout is on the way to the buyer's bank account."
  );
}

export async function fetchOpenJobs(): Promise<JobPosting[]> {
  const res = await fetch("/api/hub/jobs");
  if (!res.ok) await readError(res, "Could not load open jobs.");
  const json = await res.json();
  const raw = json?.data?.jobs ?? json?.data ?? json?.jobs ?? json;
  return Array.isArray(raw) ? raw : [];
}

export async function fetchMyJobs(): Promise<JobPosting[]> {
  const res = await fetch("/api/hub/jobs/mine");
  if (!res.ok) await readError(res, "Could not load your jobs.");
  const json = await res.json();
  const raw = json?.data?.jobs ?? json?.data ?? json?.jobs ?? json;
  return Array.isArray(raw) ? raw : [];
}

export async function createJob(
  payload: CreateJobPayload,
): Promise<JobPosting> {
  const res = await fetch("/api/hub/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) await readError(res, "Could not post this job.");
  const json = await res.json();
  return json?.data ?? json;
}

export async function fetchJob(jobId: string): Promise<JobPosting> {
  const res = await fetch(`/api/hub/jobs/${jobId}`);
  if (!res.ok) await readError(res, "Could not load this job.");
  const json = await res.json();
  return json?.data ?? json;
}

export async function closeJob(jobId: string): Promise<void> {
  const res = await fetch(`/api/hub/jobs/${jobId}/close`, { method: "POST" });
  if (!res.ok) await readError(res, "Could not close this job.");
}
