import { Suspense } from "react";
import type { Metadata } from "next";
import { ServiceUnavailableContent } from "@/components/ServiceUnavailableContent";

export const metadata: Metadata = {
  title: "Service unavailable",
  robots: { index: false, follow: false },
};

export default function ServiceUnavailablePage() {
  return (
    <Suspense fallback={null}>
      <ServiceUnavailableContent />
    </Suspense>
  );
}
