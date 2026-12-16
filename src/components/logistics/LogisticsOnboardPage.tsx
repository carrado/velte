"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CheckIcon,
  RocketIcon,
  TruckIcon,
} from "@/components/icons";
import { HubLink } from "@/components/hub/HubLink";
import {
  Field,
  OptionMenu,
  StateMenu,
  fieldClass,
} from "@/components/logistics/formParts";
import { ApiError } from "@/lib/api-client";
import { submitLogisticsApplication } from "@/services/logistics";
import { cn } from "@/lib/utils";
import type { LogisticsIdType, LogisticsServiceId } from "@/types/logistics";

const SERVICE_OPTIONS: { id: LogisticsServiceId; label: string }[] = [
  { id: "bike", label: "Bike" },
  { id: "car", label: "Car" },
  { id: "van", label: "Van" },
  { id: "others", label: "Others" },
];

const ID_TYPES: readonly LogisticsIdType[] = [
  "nin",
  "drivers_licence",
  "passport",
  "voters_card",
];
const ID_TYPE_LABELS: Record<LogisticsIdType, string> = {
  nin: "National ID (NIN)",
  drivers_licence: "Driver's licence",
  passport: "International passport",
  voters_card: "Voter's card",
};

const PERKS = [
  "Reach more customers",
  "Manage your deliveries",
  "Track performance",
];

const NEXT_STEPS = [
  "Velte reviews your business details and ID",
  "We contact you at your business email with the outcome",
  "Approved providers start receiving delivery requests on Velte",
];

type FieldName =
  | "businessName"
  | "contactEmail"
  | "phone"
  | "coverageArea"
  | "services"
  | "registrationNumber"
  | "businessAddress"
  | "directorName"
  | "idType"
  | "idNumber";
type FieldErrors = Partial<Record<FieldName, string>>;

interface LogisticsOnboardPageProps {
  /** Set when the company arrived from an invitation email. */
  inviteToken?: string;
  /** Prefilled from the invitation (the name the buyer gave). */
  initialBusinessName?: string;
  /** The invited address — fixed, so the link can't register someone else's. */
  lockedEmail?: string;
  /** Standalone page for visitors with no Velte account: no Back link, no Hub links. */
  publicMode?: boolean;
  /** In public mode, an optional way back (e.g. to the signup role picker). */
  backHref?: string;
}

export function LogisticsOnboardPage({
  inviteToken,
  initialBusinessName = "",
  lockedEmail,
  publicMode = false,
  backHref,
}: LogisticsOnboardPageProps = {}) {
  const [businessName, setBusinessName] = useState(initialBusinessName);
  const [contactEmail, setContactEmail] = useState(lockedEmail ?? "");
  const [phone, setPhone] = useState("");
  const [coverageArea, setCoverageArea] = useState("");
  const [services, setServices] = useState<LogisticsServiceId[]>([]);
  const [description, setDescription] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [directorName, setDirectorName] = useState("");
  const [idType, setIdType] = useState<LogisticsIdType | "">("");
  const [idNumber, setIdNumber] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const toggleService = (id: LogisticsServiceId) =>
    setServices((current) =>
      current.includes(id) ? current.filter((s) => s !== id) : [...current, id],
    );

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (businessName.trim().length < 2)
      next.businessName = "Enter your business name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim()))
      next.contactEmail = "Enter a valid email address.";
    if (phone.replace(/\D/g, "").length < 10)
      next.phone = "Enter a valid phone number.";
    if (!coverageArea) next.coverageArea = "Select your coverage area.";
    if (services.length === 0)
      next.services = "Choose at least one delivery service.";
    if (registrationNumber.trim().length < 4)
      next.registrationNumber = "Enter your CAC registration number.";
    if (businessAddress.trim().length < 5)
      next.businessAddress = "Enter your business address.";
    if (directorName.trim().length < 2)
      next.directorName = "Enter the director's full name.";
    if (!idType) next.idType = "Choose an ID type.";
    if (idNumber.trim().length < 5) next.idNumber = "Enter the ID number.";
    return next;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (!idType) return;

    setSubmitting(true);
    try {
      await submitLogisticsApplication({
        businessName: businessName.trim(),
        contactEmail: contactEmail.trim(),
        phone: phone.trim(),
        coverageArea,
        services,
        description: description.trim() || undefined,
        registrationNumber: registrationNumber.trim(),
        businessAddress: businessAddress.trim(),
        directorName: directorName.trim(),
        idType,
        idNumber: idNumber.trim(),
        inviteToken,
      });
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Could not submit your application. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full min-h-dvh bg-white dark:bg-canvas text-ink">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {!publicMode && (
          <HubLink
            href="/hub/logistics"
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-ink transition-colors"
          >
            <ArrowRightIcon size={14} className="rotate-180" />
            <span>Back</span>
          </HubLink>
        )}
        {publicMode && backHref && (
          <Link
            href={backHref}
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-ink transition-colors"
          >
            <ArrowRightIcon size={14} className="rotate-180" />
            <span>Back</span>
          </Link>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* ── Left: pitch ────────────────────────────────── */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-orange-100/80 via-orange-50/60 to-transparent dark:from-orange-950/30 dark:via-white/5 dark:to-transparent p-5 sm:p-8 lg:col-span-4">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-[1.08] text-ink">
              Join Velte as a
              <br />
              <span className="text-ink">Logistics Provider</span>
            </h1>
            <p className="mt-3 text-sm text-gray-600 dark:text-ink/75 leading-relaxed">
              {inviteToken
                ? "A Velte buyer wants to use your company to deliver their order. Complete your registration and verification so we can approve you."
                : "Grow your business, get more delivery opportunities, and manage your services on one trusted platform."}
            </p>
            <ul className="mt-4 space-y-2">
              {PERKS.map((perk) => (
                <li
                  key={perk}
                  className="flex items-center gap-2.5 text-sm font-semibold text-ink"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ff5500] text-white">
                    <CheckIcon size={11} weight="bold" />
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
            <img
              src="/logistics/byol-onboard-rider.jpg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none mt-4 w-full max-w-[360px] mx-auto rounded-2xl select-none"
            />
          </section>

          {/* ── Middle: form / success ─────────────────────── */}
          <section className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface shadow-xs p-5 sm:p-6 lg:col-span-5">
            {submitted ? (
              <div className="py-8 text-center space-y-3">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
                  <CheckCircleIcon size={30} weight="fill" />
                </span>
                <h2 className="text-xl font-extrabold text-ink">
                  Application received
                </h2>
                <p className="text-sm text-gray-600 dark:text-ink/70 leading-relaxed max-w-sm mx-auto">
                  Thanks, {businessName.trim()}. Velte will review your details
                  and ID, then get in touch at{" "}
                  <strong className="text-ink">{contactEmail.trim()}</strong>.
                </p>
                {!publicMode && (
                  <HubLink
                    href="/hub"
                    className="mt-2 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#ff5500] hover:bg-orange-600 text-white font-bold text-sm shadow-md shadow-orange-500/25 transition-all active:scale-95 cursor-pointer"
                  >
                    <span>Back to Hub</span>
                    <ArrowRightIcon size={16} />
                  </HubLink>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-[#ff5500]">
                    <TruckIcon size={22} />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-ink leading-tight">
                      Logistics Provider Registration
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-ink/60">
                      Fill in the details below to get verified.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Business Name"
                    htmlFor="lp-business"
                    required
                    error={errors.businessName}
                  >
                    <input
                      id="lp-business"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      maxLength={100}
                      autoComplete="organization"
                      placeholder="Enter your business name"
                      className={fieldClass}
                    />
                  </Field>

                  <Field
                    label="Contact Email"
                    htmlFor="lp-email"
                    required
                    error={errors.contactEmail}
                    hint={
                      lockedEmail
                        ? "This is the address your invitation was sent to."
                        : undefined
                    }
                  >
                    <input
                      id="lp-email"
                      type="email"
                      inputMode="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      readOnly={Boolean(lockedEmail)}
                      maxLength={160}
                      autoComplete="email"
                      placeholder="Enter your email address"
                      className={cn(
                        fieldClass,
                        lockedEmail && "bg-gray-50 dark:bg-white/5",
                      )}
                    />
                  </Field>

                  <Field
                    label="Phone Number"
                    htmlFor="lp-phone"
                    required
                    error={errors.phone}
                  >
                    <input
                      id="lp-phone"
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      maxLength={20}
                      autoComplete="tel"
                      placeholder="Enter your phone number"
                      className={fieldClass}
                    />
                  </Field>

                  <Field
                    label="Service Coverage Area"
                    required
                    error={errors.coverageArea}
                  >
                    <StateMenu
                      value={coverageArea}
                      onChange={setCoverageArea}
                      placeholder="Select area"
                    />
                  </Field>
                </div>

                <Field
                  label="Delivery Services"
                  required
                  error={errors.services}
                >
                  <div className="flex flex-wrap gap-2">
                    {SERVICE_OPTIONS.map(({ id, label }) => {
                      const on = services.includes(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          onClick={() => toggleService(id)}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer",
                            on
                              ? "border-[#ff5500] bg-orange-50 dark:bg-orange-950/40 text-[#ff5500]"
                              : "border-gray-200 dark:border-white/10 bg-surface text-ink hover:border-gray-300",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded-[5px] border",
                              on
                                ? "border-[#ff5500] bg-[#ff5500] text-white"
                                : "border-gray-300 dark:border-white/20",
                            )}
                          >
                            {on && <CheckIcon size={10} weight="bold" />}
                          </span>
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </Field>

                {/* ── KYC ──────────────────────────────────── */}
                <div className="space-y-4 border-t border-gray-100 dark:border-white/10 pt-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-ink">
                      Business verification
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-ink/60">
                      Velte checks these before approving a provider. They are
                      never shown to buyers.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field
                      label="CAC Registration Number"
                      htmlFor="lp-rc"
                      required
                      error={errors.registrationNumber}
                    >
                      <input
                        id="lp-rc"
                        value={registrationNumber}
                        onChange={(e) => setRegistrationNumber(e.target.value)}
                        maxLength={30}
                        placeholder="e.g. RC 1234567"
                        className={fieldClass}
                      />
                    </Field>

                    <Field
                      label="Director's Full Name"
                      htmlFor="lp-director"
                      required
                      error={errors.directorName}
                    >
                      <input
                        id="lp-director"
                        value={directorName}
                        onChange={(e) => setDirectorName(e.target.value)}
                        maxLength={80}
                        autoComplete="name"
                        placeholder="As it appears on the ID"
                        className={fieldClass}
                      />
                    </Field>
                  </div>

                  <Field
                    label="Business Address"
                    htmlFor="lp-address"
                    required
                    error={errors.businessAddress}
                  >
                    <input
                      id="lp-address"
                      value={businessAddress}
                      onChange={(e) => setBusinessAddress(e.target.value)}
                      maxLength={200}
                      autoComplete="street-address"
                      placeholder="Office or depot address"
                      className={fieldClass}
                    />
                  </Field>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field
                      label="Director's ID Type"
                      required
                      error={errors.idType}
                    >
                      <OptionMenu
                        value={idType}
                        onChange={setIdType}
                        options={ID_TYPES}
                        label={(v) => ID_TYPE_LABELS[v]}
                        placeholder="Select ID type"
                      />
                    </Field>

                    <Field
                      label="ID Number"
                      htmlFor="lp-idnumber"
                      required
                      error={errors.idNumber}
                    >
                      <input
                        id="lp-idnumber"
                        value={idNumber}
                        onChange={(e) => setIdNumber(e.target.value)}
                        maxLength={40}
                        autoComplete="off"
                        placeholder="Enter the ID number"
                        className={fieldClass}
                      />
                    </Field>
                  </div>
                </div>

                <Field label="Business Description" htmlFor="lp-desc">
                  <textarea
                    id="lp-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={1000}
                    rows={4}
                    placeholder="Tell us about your logistics business..."
                    className={cn(fieldClass, "resize-none")}
                  />
                </Field>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff5500] hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed px-5 py-3 text-sm font-extrabold text-white shadow-md transition-all active:scale-[0.98] cursor-pointer"
                >
                  <span>
                    {submitting ? "Submitting…" : "Submit Registration"}
                  </span>
                  {!submitting && <ArrowRightIcon size={16} />}
                </button>
              </form>
            )}
          </section>

          {/* ── Right: what happens next ───────────────────── */}
          <aside className="rounded-3xl border border-orange-200/60 dark:border-white/10 bg-gradient-to-b from-orange-50 to-white dark:from-orange-950/20 dark:to-transparent p-5 sm:p-6 lg:col-span-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 dark:bg-orange-950/40 text-[#ff5500]">
              <RocketIcon size={22} />
            </span>
            <h2 className="mt-3 text-base font-extrabold text-ink">
              What Happens Next?
            </h2>
            <ul className="mt-3 space-y-3">
              {NEXT_STEPS.map((step) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-ink/80 leading-snug"
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff5500] text-white">
                    <CheckIcon size={9} weight="bold" />
                  </span>
                  {step}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </div>
  );
}
