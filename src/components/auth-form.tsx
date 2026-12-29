"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { backend } from "@/lib/backend-browser";
import { AuthShell } from "./auth-shell";
import { ArrowDot, Button, Spinner } from "./ui";

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "An account with this email already exists. Sign in instead.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters for your password.",
};

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const auth = backend().auth;

    const result =
      mode === "signup"
        ? await auth.signUp.email({
            email,
            password,
            name: String(form.get("name")).trim(),
          })
        : await auth.signIn.email({ email, password });

    setBusy(false);
    if (result.error) {
      const code =
        (result.error as { code?: string; status?: number }).code ?? "";
      if ((result.error as { status?: number }).status === 0)
        setError(
          "We can't reach the server. Check your connection and try again.",
        );
      else
        setError(messages[code] ?? "Something went wrong. Please try again.");
      return;
    }
    if (mode === "signup" && !result.data?.session) {
      setInfo("Check your email to verify your account, then sign in.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <AuthShell>
      <h1 className="font-display text-4xl font-bold">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-slate-600">{mode === "signup" ? "Free. Your first simulated week starts in a minute." : "Sign in to continue your week."}</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        {mode === "signup" && (
          <label className="block text-sm font-medium">
            Full name
            <input name="name" required autoComplete="name" className="field mt-1.5" />
          </label>
        )}
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" required autoComplete="email" className="field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          <span className="flex items-baseline justify-between">
            Password
            {mode === "login" && (
              <Link href="/forgot-password" className="text-xs font-semibold text-brand-700 hover:underline">
                Forgot password?
              </Link>
            )}
          </span>
          <input name="password" type="password" required minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} className="field mt-1.5" />
        </label>
        {error && <p className="pop rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
        {info && <p className="pop rounded-lg bg-brand-50 px-4 py-2.5 text-sm text-brand-700">{info}</p>}
        <Button type="submit" disabled={busy} className="w-full !py-3 text-base">
          {busy ? <Spinner /> : null}
          {mode === "signup" ? "Create account" : "Sign in"}
          {!busy && <ArrowDot />}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand-700 hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href="/signup" className="font-semibold text-brand-700 hover:underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </AuthShell>
  );
}
