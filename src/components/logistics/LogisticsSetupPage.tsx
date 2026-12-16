"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ArrowRightIcon } from "@/components/icons";
import { Field } from "@/components/logistics/formParts";
import {
  LogisticsAuthCard,
  PasswordInput,
  primaryButtonClass,
} from "@/components/logistics/LogisticsAuthCard";
import { StandaloneNotice } from "@/components/logistics/StandaloneNotice";
import { ApiError } from "@/lib/api-client";
import { completeSetup, getSetupDetails } from "@/services/logisticsAccount";
import type { SetupDetails } from "@/types/logistics";

const MIN_PASSWORD_LENGTH = 8;

type State =
  | { kind: "loading" }
  | { kind: "ready"; details: SetupDetails }
  | { kind: "invalid" }
  | { kind: "error" };

// Where an approved logistics company lands from the link in its approval
// email: it chooses a password, which opens the account and signs it in. The
// link works once, so a used or expired one lands on "isn't valid" and points
// at the sign-in page.
export function LogisticsSetupPage({ token }: { token: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>(
    {},
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSetupDetails(token)
      .then((details) => {
        if (!cancelled) setState({ kind: "ready", details });
      })
      .catch((err) => {
        if (cancelled) return;
        setState(
          err instanceof ApiError && err.status === 404
            ? { kind: "invalid" }
            : { kind: "error" },
        );
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const found: typeof errors = {};
    if (password.length < MIN_PASSWORD_LENGTH)
      found.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    if (confirm !== password) found.confirm = "The two passwords don't match.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await completeSetup(token, password);
      router.replace("/logistics/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setState({ kind: "invalid" });
        return;
      }
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Couldn't set up your account. Please try again.",
      );
      setSubmitting(false);
    }
  }

  if (state.kind === "loading") {
    return <StandaloneNotice title="Opening your link…" />;
  }
  if (state.kind === "invalid") {
    return (
      <StandaloneNotice title="This setup link isn't valid" tone="warning">
        It may have been used already or have expired. If you already chose a
        password,{" "}
        <Link
          href="/logistics/login"
          className="font-bold text-[#ff5500] hover:underline"
        >
          sign in here
        </Link>
        . Otherwise, ask Velte to send you a new link.
      </StandaloneNotice>
    );
  }
  if (state.kind === "error") {
    return (
      <StandaloneNotice title="We couldn't open this link">
        Please check your connection and try the link again.
      </StandaloneNotice>
    );
  }

  const { details } = state;
  return (
    <LogisticsAuthCard
      title={`Welcome, ${details.companyName}`}
      subtitle={
        <>
          Your application is approved. Choose a password for{" "}
          <strong className="text-ink">{details.email}</strong> to open your
          logistics account.
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field
          label="Password"
          htmlFor="ls-password"
          error={errors.password}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        >
          <PasswordInput
            id="ls-password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            placeholder="Choose a password"
            invalid={Boolean(errors.password)}
          />
        </Field>

        <Field
          label="Confirm password"
          htmlFor="ls-confirm"
          error={errors.confirm}
        >
          <PasswordInput
            id="ls-confirm"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
            placeholder="Enter it again"
            invalid={Boolean(errors.confirm)}
          />
        </Field>

        <button
          type="submit"
          disabled={submitting}
          className={primaryButtonClass}
        >
          <span>
            {submitting ? "Opening your account…" : "Open my account"}
          </span>
          {!submitting && <ArrowRightIcon size={16} />}
        </button>
      </form>
    </LogisticsAuthCard>
  );
}
