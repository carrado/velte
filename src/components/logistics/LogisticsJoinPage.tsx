"use client";

import { useEffect, useState } from "react";
import { LogisticsOnboardPage } from "@/components/logistics/LogisticsOnboardPage";
import { StandaloneNotice } from "@/components/logistics/StandaloneNotice";
import { ApiError } from "@/lib/api-client";
import { getCompanyInvite } from "@/services/logistics";
import type { CompanyInviteDetails } from "@/types/logistics";

type State =
  | { kind: "loading" }
  | { kind: "ready"; invite: CompanyInviteDetails }
  | { kind: "invalid" }
  | { kind: "error" };

// Where a logistics company lands from the invitation email: the real KYC
// form, with the company name filled in and the email fixed to the address the
// invitation went to.
export function LogisticsJoinPage({ token }: { token: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    getCompanyInvite(token)
      .then((invite) => {
        if (!cancelled) setState({ kind: "ready", invite });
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

  if (state.kind === "loading") {
    return <StandaloneNotice title="Opening your invitation…" />;
  }
  if (state.kind === "invalid") {
    return (
      <StandaloneNotice title="This invitation link isn't valid">
        Check that you opened the full link from the email, or ask the buyer to
        send a new invitation.
      </StandaloneNotice>
    );
  }
  if (state.kind === "error") {
    return (
      <StandaloneNotice title="We couldn't open this invitation">
        Please check your connection and try the link again.
      </StandaloneNotice>
    );
  }

  const { invite } = state;
  if (invite.status === "submitted") {
    return (
      <StandaloneNotice title="Application already submitted" tone="success">
        We have your application for {invite.companyName} and Velte is reviewing
        it. Nothing more to do for now.
      </StandaloneNotice>
    );
  }
  if (invite.expired) {
    return (
      <StandaloneNotice title="This invitation has expired" tone="warning">
        Ask the buyer to send a new invitation, or apply directly from a Velte
        account.
      </StandaloneNotice>
    );
  }

  return (
    <LogisticsOnboardPage
      publicMode
      inviteToken={token}
      initialBusinessName={invite.companyName}
      lockedEmail={invite.email}
    />
  );
}
