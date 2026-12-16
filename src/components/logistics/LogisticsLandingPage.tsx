"use client";

import {
  ArrowRightIcon,
  CheckCircleIcon,
  MapPinIcon,
  RocketIcon,
  ShieldCheckIcon,
  TruckIcon,
  UserPlusIcon,
} from "@/components/icons";
import { HubLink } from "@/components/hub/HubLink";

const ONBOARD_HREF = "/hub/logistics/onboard";

const STEPS = [
  {
    title: "1. Register",
    body: "Create your logistics provider account.",
    icon: UserPlusIcon,
  },
  {
    title: "2. Add Your Services",
    body: "List your delivery options and coverage.",
    icon: TruckIcon,
  },
  {
    title: "3. Get Approved",
    body: "We'll review and activate your account.",
    icon: CheckCircleIcon,
  },
  {
    title: "4. Start Delivering",
    body: "Receive and manage delivery requests.",
    icon: RocketIcon,
  },
];

export function LogisticsLandingPage() {
  return (
    <div className="w-full min-h-dvh bg-white dark:bg-canvas text-ink">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-8">
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className="relative overflow-hidden w-full">
          <div
            aria-hidden="true"
            className="absolute right-0 top-0 bottom-0 w-full lg:w-[54%] rounded-l-[140px] sm:rounded-l-[200px] bg-gradient-to-bl from-orange-200/50 via-orange-100/35 to-transparent pointer-events-none"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center py-4 sm:py-6">
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-ink leading-[1.05]">
                Bring Your Own
                <br />
                <span className="text-[#ff5500]">Logistics</span>
              </h1>
              <p className="text-sm sm:text-lg text-gray-600 dark:text-ink/75 leading-relaxed max-w-xl">
                Connect your trusted delivery provider and manage your delivery
                your way.
              </p>
              <div className="pt-1">
                <HubLink
                  href={ONBOARD_HREF}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#ff5500] hover:bg-orange-600 text-white font-bold text-sm shadow-md shadow-orange-500/25 transition-all active:scale-95 cursor-pointer"
                >
                  <span>Onboard Your Logistics Service</span>
                  <ArrowRightIcon size={16} />
                </HubLink>
              </div>
            </div>

            {/* Courier photo with floating proof points */}
            <div className="lg:col-span-5 relative flex justify-center">
              <div className="relative w-full max-w-[460px] aspect-[4/3]">
                <img
                  src="/logistics/byol-hero-courier.jpg"
                  alt="Velte delivery courier holding a parcel"
                  className="h-full w-full rounded-3xl object-cover shadow-xl shadow-orange-500/20 select-none"
                />

                <div className="absolute top-3 right-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 dark:bg-canvas/95 border border-gray-100 dark:border-white/10 shadow-lg text-xs font-bold text-ink">
                  <ShieldCheckIcon size={14} className="text-emerald-500" />
                  <span>Secure 6-digit pickup code</span>
                </div>

                <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/95 dark:bg-canvas/95 border border-gray-100 dark:border-white/10 shadow-lg">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-50 dark:bg-orange-950/40 text-[#ff5500]">
                    <MapPinIcon size={16} />
                  </span>
                  <span className="text-xs font-bold text-ink leading-tight">
                    Bike · Car · Van
                    <span className="block text-[10px] font-medium text-gray-500 dark:text-ink/60">
                      Deliveries across Nigeria
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── How it works ─────────────────────────────────────── */}
        <section
          aria-labelledby="byol-how-it-works"
          className="rounded-3xl border border-gray-200 dark:border-white/10 bg-surface shadow-xs p-5 sm:p-6 lg:flex lg:items-center lg:gap-8"
        >
          <div className="lg:w-56 lg:shrink-0 lg:border-r lg:border-gray-200 dark:lg:border-white/10 lg:pr-6">
            <h2
              id="byol-how-it-works"
              className="text-xl font-extrabold text-ink"
            >
              How It Works
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-ink/60">
              Get started in just a few simple steps.
            </p>
          </div>

          <ol className="mt-5 lg:mt-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:flex-1">
            {STEPS.map(({ title, body, icon: Icon }) => (
              <li
                key={title}
                className="flex items-start gap-3 lg:flex-col lg:items-center lg:text-center"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-950/40 text-[#ff5500]">
                  <Icon size={22} />
                </span>
                <div>
                  <p className="text-sm font-bold text-ink">{title}</p>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-ink/60 leading-relaxed">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* ── For logistics providers ──────────────────────────── */}
        <section className="grid grid-cols-1 sm:grid-cols-2 items-center gap-5 rounded-3xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200/60 dark:border-white/10 p-5 sm:p-8">
          <div className="space-y-3 sm:max-w-md">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-ink">
              For Logistics Providers
            </h2>
            <p className="text-sm sm:text-base text-gray-600 dark:text-ink/75 leading-relaxed">
              Grow your delivery business with Velte and reach more customers.
            </p>
            <HubLink
              href={ONBOARD_HREF}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#ff5500] hover:bg-orange-600 text-white font-bold text-sm shadow-md shadow-orange-500/25 transition-all active:scale-95 cursor-pointer"
            >
              <span>Register Your Business</span>
              <ArrowRightIcon size={16} />
            </HubLink>
          </div>
          <img
            src="/logistics/byol-banner-van.jpg"
            alt="Velte delivery van"
            className="w-full h-auto rounded-2xl select-none"
          />
        </section>
      </div>
    </div>
  );
}
