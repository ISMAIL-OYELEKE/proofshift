import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { safeNext } from "@/lib/next-path";

export const metadata: Metadata = { title: "Create account", description: "Create a free ProofShift account and start a simulated first week from any job ad." };

// Served fresh on every visit, so nobody gets a saved copy of an old design after a deploy.
export const dynamic = "force-dynamic";

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const q = await searchParams;
  return <AuthForm mode="signup" next={safeNext(q.next)} startAs={q.as === "employer" ? "employer" : "candidate"} />;
}
