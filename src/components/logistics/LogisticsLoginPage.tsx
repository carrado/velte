"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ArrowRightIcon } from "@/components/icons";
import { Field, fieldClass } from "@/components/logistics/formParts";
import {
  LogisticsAuthCard,
  PasswordInput,
  primaryButtonClass,
} from "@/components/logistics/LogisticsAuthCard";
import { ApiError } from "@/lib/api-client";
import { loginLogisticsFirm } from "@/services/logisticsAccount";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LogisticsLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const found: typeof errors = {};
    if (!EMAIL_RE.test(email.trim()))
      found.email = "Enter a valid email address.";
    if (!password) found.password = "Enter your password.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await loginLogisticsFirm(email.trim(), password);
      router.replace("/logistics/dashboard");
    } catch (err) {
      toast.error(
        err instanceof ApiError && err.status === 401
          ? "That email and password don't match."
          : err instanceof ApiError
            ? err.message
            : "Couldn't sign you in. Please try again.",
      );
      setSubmitting(false);
    }
  }

  return (
    <LogisticsAuthCard
      title="Logistics sign in"
      subtitle="Sign in to manage your coverage areas, prices and fleet."
      footer={
        <>
          Approved but haven&apos;t chosen a password yet? Open the link in your
          approval email.
          <br />
          New to Velte?{" "}
          <Link
            href="/logistics/join"
            className="font-bold text-[#ff5500] hover:underline"
          >
            Apply as a logistics provider
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Business email" htmlFor="lg-email" error={errors.email}>
          <input
            id="lg-email"
            type="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            maxLength={160}
            placeholder="Enter your business email"
            className={fieldClass}
          />
        </Field>

        <Field label="Password" htmlFor="lg-password" error={errors.password}>
          <div className="mb-1.5 flex justify-end">
            <Link
              href="/auth/forgot-password"
              className="text-xs font-bold text-[#ff5500] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="lg-password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="Enter your password"
            invalid={Boolean(errors.password)}
          />
        </Field>

        <button
          type="submit"
          disabled={submitting}
          className={primaryButtonClass}
        >
          <span>{submitting ? "Signing in…" : "Sign in"}</span>
          {!submitting && <ArrowRightIcon size={16} />}
        </button>
      </form>
    </LogisticsAuthCard>
  );
}
