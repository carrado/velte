"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { firmKeys } from "@/components/logistics/portal/LogisticsShell";
import {
  acceptJob,
  declineJob,
  deliverJob,
  startJob,
} from "@/services/logisticsJobs";
import type { LogisticsJob } from "@/types/logistics";

/* The four things a firm does to a job. Each one rewrites the cached job from
   the server's answer (so the detail page moves to its next stage without a
   refetch) and invalidates the board and the overview, whose counts and queue
   just changed. Errors surface as a toast with the backend's own words — they
   are usually specific ("the offer has expired", "that code isn't right"). */

export function useJobActions() {
  const queryClient = useQueryClient();

  const refresh = (job: LogisticsJob) => {
    queryClient.setQueryData(firmKeys.job(job.id), job);
    void queryClient.invalidateQueries({ queryKey: firmKeys.jobs });
    void queryClient.invalidateQueries({ queryKey: firmKeys.overview });
  };

  const onError = (err: unknown) => {
    toast.error(err instanceof Error ? err.message : "Something went wrong.");
    // The job may have moved on without us (expired, cancelled): re-read.
    void queryClient.invalidateQueries({ queryKey: firmKeys.jobs });
    void queryClient.invalidateQueries({ queryKey: ["logistics", "job"] });
    void queryClient.invalidateQueries({ queryKey: firmKeys.overview });
  };

  const accept = useMutation({
    mutationFn: (id: string) => acceptJob(id),
    onSuccess: (job) => {
      refresh(job);
      toast.success(
        "Job accepted. Pickup and drop-off details are now unlocked.",
      );
    },
    onError,
  });

  const decline = useMutation({
    mutationFn: (v: { id: string; reason?: string }) =>
      declineJob(v.id, v.reason),
    onSuccess: (job) => {
      refresh(job);
      toast.success("Job declined.");
    },
    onError,
  });

  const start = useMutation({
    mutationFn: (id: string) => startJob(id),
    onSuccess: (job) => {
      refresh(job);
      toast.success("Delivery started.");
    },
    onError,
  });

  const deliver = useMutation({
    mutationFn: (v: { id: string; code: string; note?: string }) =>
      deliverJob(v.id, v.code, v.note),
    onSuccess: (job) => {
      refresh(job);
      toast.success("Delivery confirmed. Nice work.");
    },
    onError,
  });

  return { accept, decline, start, deliver };
}
