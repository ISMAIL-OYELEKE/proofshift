import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { safeNext } from "@/lib/next-path";

export const metadata: Metadata = { title: "Sign in", description: "Sign in to continue your simulated first week on ProofShift." };

// Served fresh on every visit, so nobody gets a saved copy of an old design after a deploy.
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  return <AuthForm mode="login" next={safeNext(params.next)} verified={params.verified === "1"} />;
}
