"use client";

import { useState, type ElementType } from "react";
import { Motorcycle } from "@/components/icons/material";
import { AnimatePresence, motion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeftIcon as ArrowLeft,
  ArrowRightIcon as ArrowRight,
  BuildingIcon as Building2,
  InfoIcon as Info,
  ShieldCheckIcon as ShieldCheck,
  TruckIcon as Truck,
  CloseIcon as X,
} from "@/components/icons";
import { modalScrimClass } from "@/lib/modalScrim";
import { ApiError } from "@/lib/api-client";
import { DeliveryOptionList } from "@/components/delivery/DeliveryOptionList";
import {
  inviteLogisticsCompany,
  quoteDelivery,
  suggestRider,
} from "@/services/logistics";
import { cn } from "@/lib/utils";
import type { ByolCourier } from "@/types/cart";
import type { DeliveryCheck, DeliveryOption } from "@/types/logistics";

type CourierKind = "velte" | "company" | "personal";

interface ByolModalProps {
  open: boolean;
  onClose: () => void;
  productId: string;
  /** The vendor the order is bought from; Velte delivery companies are looked
   *  up against the vendor's location. */
  vendorId?: string;
  productTitle?: string;
  vendorName?: string;
  /** The state the order is going to, and whether a personal rider is allowed
   *  for it. A rider is only for deliveries inside the vendor's state. */
  deliveryState?: string;
  check?: DeliveryCheck | null;
  /** Called once the courier is invited, so the caller can attach it to the
   *  cart and the order gets a pickup PIN at checkout. */
  onConfirmByol?: (courier: ByolCourier) => void;
}

const COURIER_OPTIONS: {
  id: CourierKind;
  label: string;
  desc: string;
  icon: ElementType;
}[] = [
  {
    id: "velte",
    label: "Velte Delivery Partner",
    desc: "Vetted logistics companies on Velte. Compare prices, pick one and track the delivery here. They're paid only once you receive it.",
    icon: Truck,
  },
  {
    id: "company",
    label: "Your Own Company",
    desc: "A delivery business you already use, such as GIG, Fez or Red Star. We invite them to Velte.",
    icon: Building2,
  },
  {
    id: "personal",
    label: "Personal Dispatch",
    desc: "A dispatch rider you know, for deliveries inside the vendor's state.",
    icon: Motorcycle,
  },
];

const inputClass =
  "w-full h-10 px-3 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs text-ink placeholder:text-gray-400 focus:outline-none focus:border-orange-500";

function byolErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.status === 401
      ? "Sign in to add your own courier."
      : err.message;
  }
  return "Something went wrong. Please try again.";
}

/** The Velte delivery companies that can carry this vendor's goods to the
 *  buyer's state, priced for the journey. Without an address the price is an
 *  estimate; the cart reprices exactly once the address is typed. */
function VelteStep({
  vendorId,
  state,
  onBack,
  onPick,
}: {
  vendorId: string;
  state: string;
  onBack: () => void;
  onPick: (option: DeliveryOption) => void;
}) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["delivery-quote", vendorId, state],
    queryFn: () => quoteDelivery({ vendorId, state }),
    staleTime: 60_000,
    retry: false,
  });

  return (
    <>
      <div className="overflow-y-auto space-y-4 pt-5 pr-1 text-sm text-ink flex-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            Back
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-100 bg-orange-50 dark:bg-orange-950/40 dark:border-orange-900/40 px-3 py-1 text-xs font-semibold text-orange-600">
            <Truck size={12} />
            Velte Delivery Partner
          </span>
        </div>

        {isPending ? (
          <div className="space-y-2.5">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-[68px] animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5"
              />
            ))}
          </div>
        ) : isError ? (
          <p className="rounded-2xl border border-gray-200 dark:border-white/10 p-4 text-xs text-gray-600 dark:text-ink/70">
            {"We couldn't look up delivery companies. "}
            <button
              type="button"
              onClick={() => void refetch()}
              className="font-bold text-[#ff5500] hover:underline cursor-pointer"
            >
              Try again
            </button>
          </p>
        ) : data.options.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 dark:border-white/15 p-5 text-center">
            <p className="text-sm font-bold text-ink">
              No Velte company covers this route yet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-ink/60">
              {data.reason ??
                `None of our delivery partners cover ${state} from this vendor's location.`}{" "}
              You can still bring your own company or rider.
            </p>
          </div>
        ) : (
          <>
            <p className="text-xs text-gray-600 dark:text-ink/70">
              Prices are for delivery to {state}. You&apos;ll enter your exact
              address in the cart, and the price is confirmed there before you
              pay.
            </p>
            <DeliveryOptionList options={data.options} onSelect={onPick} />
          </>
        )}
      </div>
    </>
  );
}

export function ByolModal({
  open,
  onClose,
  productId,
  vendorId,
  deliveryState = "",
  check = null,
  productTitle = "this item",
  vendorName = "the vendor",
  onConfirmByol,
}: ByolModalProps) {
  // Step 1 asks which kind of courier; step 2 is that kind's own form.
  const [kind, setKind] = useState<CourierKind | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const isCompany = kind === "company";

  const handleClose = () => {
    if (submitting) return;
    setKind(null);
    onClose();
  };

  const finish = (message: string) => {
    if (kind && kind !== "velte") {
      onConfirmByol?.({
        courierKind: kind,
        courierName: name.trim(),
        courierPhone: kind === "personal" ? phone.trim() : null,
        courierEmail: kind === "company" ? email.trim() : null,
      });
    }
    toast.success(message);
    setKind(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !kind) return;

    if (name.trim().length < 2) {
      toast.error(
        isCompany
          ? "Enter the logistics company's name."
          : "Enter the rider's name.",
      );
      return;
    }

    if (isCompany) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        toast.error("Enter the company's email address.");
        return;
      }
      setSubmitting(true);
      try {
        const { status } = await inviteLogisticsCompany({
          companyName: name.trim(),
          email: email.trim(),
        });
        finish(
          status === "invited"
            ? `We've emailed ${name.trim()} an invitation to join Velte.`
            : status === "already_onboarded"
              ? `${name.trim()} is already a Velte logistics provider.`
              : status === "already_applied"
                ? `${name.trim()} has already applied to join Velte.`
                : "That company has already been invited, so no new email was sent.",
        );
      } catch (err) {
        toast.error(byolErrorMessage(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (phone.replace(/\D/g, "").length < 10) {
      toast.error("Enter the rider's phone number.");
      return;
    }
    setSubmitting(true);
    try {
      const { status } = await suggestRider({
        name: name.trim(),
        phone: phone.trim(),
        productId,
        state: deliveryState,
        productTitle,
        vendorName,
      });
      finish(
        status === "already_notified"
          ? `${name.trim()} has already been told you chose them.`
          : `${name.trim()} has been told you chose them.`,
      );
    } catch (err) {
      toast.error(byolErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="byol-modal-title"
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 overflow-y-auto",
        modalScrimClass(),
      )}
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-xl rounded-3xl bg-surface border border-gray-200 dark:border-white/10 shadow-2xl p-5 sm:p-7 overflow-hidden my-auto max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-100 dark:border-white/5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-orange-500/10 dark:bg-orange-500/20 text-[#ff5500] flex items-center justify-center shrink-0 border border-orange-500/20">
              <Motorcycle
                size={26}
                weight="duotone"
                className="text-[#ff5500]"
              />
            </div>
            <div>
              <h3
                id="byol-modal-title"
                className="text-lg font-bold text-ink leading-tight"
              >
                Bring Your Own Logistics (BYOL)
              </h3>
              <p className="text-xs text-gray-500 dark:text-ink/60 mt-0.5">
                Send your own courier to pick up from {vendorName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="h-8 w-8 rounded-full flex items-center justify-center text-gray-400 hover:text-ink hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {kind === null ? (
            /* ── Step 1: company or personal dispatch ───────────── */
            <motion.div
              key="choose"
              initial={{ opacity: 0, x: -32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -32 }}
              transition={{ duration: 0.2 }}
              className="overflow-y-auto space-y-6 pt-5 pr-1 text-sm text-ink flex-1"
            >
              <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent border border-emerald-500/20 p-3.5 flex items-start gap-3">
                <ShieldCheck
                  size={20}
                  className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                />
                <div className="text-xs leading-relaxed">
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">
                    Secure Handover Verification
                  </span>
                  <p className="text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                    Your courier inspects the item, and handover is confirmed
                    once the 6-digit pickup PIN is validated with the vendor.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-ink">
                  Who will deliver your order?
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {COURIER_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    // A personal rider is only for the vendor's own state.
                    const blocked =
                      option.id === "velte"
                        ? !deliveryState || !vendorId
                        : option.id === "personal" &&
                          (!deliveryState || !check || !check.personalRider);
                    const blockedReason = !deliveryState
                      ? "Choose the state this is going to first."
                      : option.id === "velte"
                        ? "We can't look up delivery companies for this listing."
                        : (check?.reason ?? "Checking…");
                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled={blocked}
                        onClick={() => setKind(option.id)}
                        className={cn(
                          "group relative flex flex-col text-left p-4 rounded-2xl border bg-surface enabled:hover:border-orange-500 enabled:hover:bg-orange-50/50 dark:enabled:hover:bg-orange-950/20 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
                          option.id === "velte"
                            ? "sm:col-span-2 border-orange-300 bg-orange-50/40 dark:border-orange-500/40 dark:bg-orange-950/10"
                            : "border-gray-200 dark:border-white/10",
                        )}
                      >
                        {option.id === "velte" && (
                          <span className="absolute right-3 top-3 rounded-full bg-[#ff5500] px-2 py-0.5 text-[10px] font-black text-white">
                            Recommended
                          </span>
                        )}
                        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-[#ff5500]">
                          <Icon size={20} />
                        </span>
                        <span className="text-sm font-bold text-ink">
                          {option.label}
                        </span>
                        <span className="mt-1 text-[11px] leading-snug text-gray-500 dark:text-ink/60">
                          {option.desc}
                        </span>
                        {blocked ? (
                          <span className="mt-3 text-[11px] font-semibold leading-snug text-amber-700 dark:text-amber-400">
                            {blockedReason}
                          </span>
                        ) : (
                          <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#ff5500]">
                            Continue
                            <ArrowRight
                              size={12}
                              className="transition-transform group-hover:translate-x-0.5"
                            />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          ) : kind === "velte" && vendorId ? (
            /* ── Step 2 (Velte): pick one of our delivery companies ── */
            <motion.div
              key="velte"
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 32 }}
              transition={{ duration: 0.2 }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <VelteStep
                vendorId={vendorId}
                state={deliveryState}
                onBack={() => setKind(null)}
                onPick={(option) => {
                  onConfirmByol?.({
                    courierKind: "company",
                    courierName: option.companyName,
                    courierEmail: null,
                    courierPhone: null,
                    logisticsFirmId: option.firmId,
                  });
                  toast.success(
                    `${option.companyName} will deliver this order.`,
                  );
                  setKind(null);
                  onClose();
                }}
              />
            </motion.div>
          ) : (
            /* ── Step 2: that kind's own form ───────────────────── */
            <motion.form
              key={kind}
              onSubmit={handleSubmit}
              noValidate
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 32 }}
              transition={{ duration: 0.2 }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="overflow-y-auto space-y-4 pt-5 pr-1 text-sm text-ink flex-1">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setKind(null)}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-ink transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <ArrowLeft size={14} />
                    Back
                  </button>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-100 bg-orange-50 dark:bg-orange-950/40 dark:border-orange-900/40 px-3 py-1 text-xs font-semibold text-orange-600">
                    {isCompany ? (
                      <Building2 size={12} />
                    ) : (
                      <Motorcycle size={12} weight="bold" />
                    )}
                    {isCompany ? "Logistics Company" : "Personal Dispatch"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="byol-name"
                      className="block text-xs font-semibold text-gray-700 dark:text-ink/80 mb-1"
                    >
                      {isCompany ? "Company Name" : "Rider Name"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="byol-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={100}
                      autoComplete="off"
                      placeholder={
                        isCompany ? "e.g. Fez Delivery" : "e.g. Ibrahim"
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="byol-contact"
                      className="block text-xs font-semibold text-gray-700 dark:text-ink/80 mb-1"
                    >
                      {isCompany ? "Company Email" : "Rider Phone Number"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="byol-contact"
                      type={isCompany ? "email" : "tel"}
                      inputMode={isCompany ? "email" : "tel"}
                      value={isCompany ? email : phone}
                      onChange={(e) =>
                        isCompany
                          ? setEmail(e.target.value)
                          : setPhone(e.target.value)
                      }
                      maxLength={isCompany ? 160 : 20}
                      autoComplete="off"
                      placeholder={
                        isCompany ? "e.g. hello@fez.ng" : "e.g. 08012345678"
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <p className="flex items-start gap-1.5 text-[11px] leading-snug text-gray-500 dark:text-ink/60">
                  <Info size={13} className="mt-px shrink-0 text-[#ff5500]" />
                  <span>
                    {isCompany
                      ? "We'll email the company an invitation to register with Velte."
                      : "We'll let your rider know you've chosen them for this order."}
                  </span>
                </p>
              </div>

              <div className="pt-4 mt-2 border-t border-gray-100 dark:border-white/5 flex flex-col-reverse sm:flex-row gap-2.5 sm:items-center sm:justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={submitting}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-bold text-gray-600 dark:text-ink/80 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer text-center disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#ff5500] hover:bg-orange-600 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>
                    {submitting
                      ? isCompany
                        ? "Sending invite…"
                        : "Texting rider…"
                      : isCompany
                        ? "Invite company"
                        : "Invite rider"}
                  </span>
                  {!submitting && <ArrowRight size={14} />}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
