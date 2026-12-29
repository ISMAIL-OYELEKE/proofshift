import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/password-reset";

export const metadata: Metadata = { title: "Set a new password", description: "Choose a new password for your ProofShift account.", robots: { index: false } };

// Served fresh on every visit, so nobody gets a saved copy of an old design after a deploy.
export const dynamic = "force-dynamic";

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
