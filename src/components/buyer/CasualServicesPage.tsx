"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { WrenchIcon } from "@/components/icons/hero";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import {
  createCasualService,
  deleteCasualService,
  fetchMyCasualServices,
  updateCasualService,
} from "@/services/casualServices";
import { useBuyerStore } from "@/store/buyerStore";
import { cn } from "@/lib/utils";
import {
  CASUAL_SERVICE_CATEGORIES,
  CASUAL_SERVICE_CATEGORY_LABELS,
  type CasualContactPreference,
  type CasualService,
  type CasualServiceCategory,
  type CasualServiceInput,
} from "@/types/casualService";

const EMPTY_FORM: CasualServiceInput = {
  title: "",
  description: "",
  category: "home_services",
  priceRange: "",
  location: "",
  contactPreference: "whatsapp",
};

function messageFrom(err: unknown, fallback: string) {
  if (err instanceof ApiError && err.message) return err.message;
  return fallback;
}

export function CasualServicesPage() {
  const buyer = useBuyerStore((s) => s.buyer);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CasualServiceInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.casualServices.mine,
    queryFn: fetchMyCasualServices,
    enabled: Boolean(buyer),
    staleTime: 15_000,
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload: CasualServiceInput = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        priceRange: form.priceRange?.trim() || undefined,
        location: form.location?.trim() || undefined,
        contactPreference: form.contactPreference,
      };
      if (editingId) return updateCasualService(editingId, payload);
      return createCasualService(payload);
    },
    onSuccess: (next) => {
      queryClient.setQueryData(queryKeys.casualServices.mine, {
        services: next.services,
        limit: next.limit,
        remaining: next.remaining,
      });
      setForm(EMPTY_FORM);
      setEditingId(null);
      toast.success(editingId ? "Service updated." : "Service listed.");
    },
    onError: (err) =>
      toast.error(messageFrom(err, "Couldn't save that service.")),
  });

  const remove = useMutation({
    mutationFn: deleteCasualService,
    onSuccess: (next) => {
      queryClient.setQueryData(queryKeys.casualServices.mine, next);
      if (editingId) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      toast.success("Service removed.");
    },
    onError: (err) =>
      toast.error(messageFrom(err, "Couldn't remove that service.")),
  });

  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateCasualService(id, { isActive }),
    onSuccess: (next) => {
      queryClient.setQueryData(queryKeys.casualServices.mine, {
        services: next.services,
        limit: next.limit,
        remaining: next.remaining,
      });
    },
    onError: (err) =>
      toast.error(messageFrom(err, "Couldn't update that service.")),
  });

  if (!buyer) {
    return (
      <div className="h-full overflow-y-auto">
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <WrenchIcon size={40} className="mx-auto text-orange-500" />
          <h1 className="mt-4 text-lg font-bold text-ink">
            Sign in to offer a service
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Open the menu and continue with Google. You can list up to three
            services here — this stays a buyer account, not a business
            dashboard.
          </p>
        </div>
      </div>
    );
  }

  const services = data?.services ?? [];
  const limit = data?.limit ?? 3;
  const atLimit = !editingId && services.length >= limit;

  function startEdit(service: CasualService) {
    setEditingId(service.id);
    setForm({
      title: service.title,
      description: service.description,
      category: service.category,
      priceRange: service.priceRange ?? "",
      location: service.location ?? "",
      contactPreference: service.contactPreference,
    });
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <header className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Your services
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            List up to {limit} services you offer on the side. People can find
            them in search. A full business catalogue still lives on a vendor
            account.
          </p>
          <p className="mt-2 text-xs font-medium text-orange-600">
            {isLoading ? "Loading…" : `${services.length} of ${limit} listed`}
          </p>
        </header>

        <form
          className="mb-8 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (atLimit || save.isPending) return;
            save.mutate();
          }}
        >
          <h2 className="text-sm font-semibold text-ink">
            {editingId ? "Edit service" : "Offer a service"}
          </h2>
          <div className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm">
              <span className="font-medium text-ink">Title</span>
              <input
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                maxLength={100}
                required
                placeholder="Home AC servicing in Ikeja"
                className="rounded-xl border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-orange-400"
              />
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium text-ink">What you do</span>
              <textarea
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                maxLength={500}
                required
                rows={4}
                placeholder="Say what is included, where you work, and how someone should reach you."
                className="rounded-xl border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-orange-400"
              />
              <span className="text-xs text-gray-400">
                At least 50 characters. {form.description.trim().length}/500
              </span>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                <span className="font-medium text-ink">Category</span>
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.target.value as CasualServiceCategory,
                    }))
                  }
                  className="rounded-xl border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                >
                  {CASUAL_SERVICE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {CASUAL_SERVICE_CATEGORY_LABELS[category]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium text-ink">How to reach you</span>
                <select
                  value={form.contactPreference}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      contactPreference: event.target
                        .value as CasualContactPreference,
                    }))
                  }
                  className="rounded-xl border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="phone">Phone</option>
                  <option value="email">Email</option>
                </select>
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                <span className="font-medium text-ink">Price range</span>
                <input
                  value={form.priceRange ?? ""}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      priceRange: event.target.value,
                    }))
                  }
                  maxLength={60}
                  placeholder="₦5,000 – ₦15,000"
                  className="rounded-xl border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                />
              </label>
              <label className="grid gap-1 text-sm">
                <span className="font-medium text-ink">Area</span>
                <input
                  value={form.location ?? ""}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      location: event.target.value,
                    }))
                  }
                  maxLength={80}
                  placeholder="Ikeja, Lagos"
                  className="rounded-xl border border-gray-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-orange-400"
                />
              </label>
            </div>
          </div>
          {atLimit ? (
            <p className="mt-4 text-sm text-gray-500">
              You already have {limit} services. Remove one before adding
              another.
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={atLimit || save.isPending}
              className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {save.isPending
                ? "Saving…"
                : editingId
                  ? "Save changes"
                  : "List service"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-ink"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>

        <ul className="grid gap-3">
          {services.map((service) => (
            <li
              key={service.id}
              className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-white/5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-orange-600">
                    {CASUAL_SERVICE_CATEGORY_LABELS[service.category]}
                    {!service.isActive ? " · Hidden" : ""}
                  </p>
                  <h3 className="mt-1 font-semibold text-ink">
                    {service.title}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {service.description}
                  </p>
                  <p className="mt-2 text-xs text-gray-400">
                    {[
                      service.priceRange,
                      service.location,
                      service.contactPreference,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(service)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-ink"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggle.mutate({
                      id: service.id,
                      isActive: !service.isActive,
                    })
                  }
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-medium",
                    service.isActive
                      ? "border-gray-200 text-ink"
                      : "border-orange-200 text-orange-600",
                  )}
                >
                  {service.isActive ? "Hide" : "Show again"}
                </button>
                <button
                  type="button"
                  onClick={() => remove.mutate(service.id)}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-red-600"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
