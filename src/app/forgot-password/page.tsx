import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/password-reset";

export const metadata: Metadata = { title: "Forgot password", description: "Get a link by email to set a new ProofShift password." };

// Served fresh on every visit, so nobody gets a saved copy of an old design after a deploy.
export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <ForgotPasswordForm />
    </AuthShell>
  );
}
