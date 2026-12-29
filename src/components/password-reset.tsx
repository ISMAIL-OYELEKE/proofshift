"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { backend } from "@/lib/backend-browser";
import { ArrowDot, Button, Spinner } from "./ui";

const backLink = "font-semibold text-brand-700 hover:underline";

/** Step 1: ask for a reset link by email. The answer is the same whether or not the account exists. */
export function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    const result = await backend().auth.requestPasswordReset({ email, redirectTo: `${location.origin}/reset-password` });
    setBusy(false);
    const status = (result.error as { status?: number } | null)?.status;
    if (result.error && (status === 0 || (status ?? 0) >= 500 || status === 404)) {
      setError(status === 0 ? "We can't reach the server. Check your connection and try again." : "We couldn't send the email just now. Please try again in a few minutes.");
      return;
    }
    setSent(true);
  }

  if (sent)
    return (
      <>
        <h1 className="font-display text-4xl font-bold">Check your email</h1>
        <p className="mt-3 leading-7 text-slate-600">If an account uses that address, a link to set a new password is on its way. It can take a minute, and it may land in spam.</p>
        <p className="mt-6 text-sm">
          <Link href="/login" className={backLink}>
            Back to sign in
          </Link>
        </p>
      </>
    );

  return (
    <>
      <h1 className="font-display text-4xl font-bold">Forgot your password?</h1>
      <p className="mt-2 text-slate-600">Enter the email you signed up with and we will send you a link to set a new one.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" required autoComplete="email" className="field mt-1.5" />
        </label>
        {error && <p className="pop rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full !py-3 text-base">
          {busy ? <Spinner /> : null}
          {busy ? "Sending the link…" : "Send reset link"}
          {!busy && <ArrowDot />}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        Remembered it?{" "}
        <Link href="/login" className={backLink}>
          Sign in
        </Link>
      </p>
    </>
  );
}

/** Step 2: the emailed link lands here with a token; choose a new password. */
export function ResetPasswordForm() {
  const token = useSearchParams().get("token");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const newPassword = String(form.get("password"));
    if (newPassword !== String(form.get("confirm"))) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError(null);
    const result = await backend().auth.resetPassword({ token: token ?? "", newPassword });
    setBusy(false);
    if (result.error) {
      const status = (result.error as { status?: number }).status;
      setError(status === 0 ? "We can't reach the server. Check your connection and try again." : "This link has expired or was already used. Ask for a new one.");
      return;
    }
    setDone(true);
  }

  if (!token)
    return (
      <>
        <h1 className="font-display text-4xl font-bold">This link is not complete</h1>
        <p className="mt-3 leading-7 text-slate-600">Open the link from your email again, or ask for a new one.</p>
        <p className="mt-6 text-sm">
          <Link href="/forgot-password" className={backLink}>
            Send a new link
          </Link>
        </p>
      </>
    );

  if (done)
    return (
      <>
        <h1 className="font-display text-4xl font-bold">Password changed</h1>
        <p className="mt-3 leading-7 text-slate-600">You can sign in with your new password now.</p>
        <p className="mt-6 text-sm">
          <Link href="/login" className={backLink}>
            Go to sign in
          </Link>
        </p>
      </>
    );

  return (
    <>
      <h1 className="font-display text-4xl font-bold">Set a new password</h1>
      <p className="mt-2 text-slate-600">Use at least 8 characters.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label className="block text-sm font-medium">
          New password
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className="field mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          Type it again
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field mt-1.5" />
        </label>
        {error && (
          <p className="pop rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {error}{" "}
            {error.startsWith("This link") && (
              <Link href="/forgot-password" className="font-semibold underline">
                Send a new link
              </Link>
            )}
          </p>
        )}
        <Button type="submit" disabled={busy} className="w-full !py-3 text-base">
          {busy ? <Spinner /> : null}
          {busy ? "Saving…" : "Save new password"}
          {!busy && <ArrowDot />}
        </Button>
      </form>
    </>
  );
}
