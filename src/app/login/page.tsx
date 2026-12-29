import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to continue your simulated first week on ProofShift." };

// Served fresh on every visit, so nobody gets a saved copy of an old design after a deploy.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
