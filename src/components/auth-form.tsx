"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { backend } from "@/lib/backend-browser";
import { AuthShell } from "./auth-shell";
import { ArrowDot, Button, Spinner, cx } from "./ui";

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "An account with this email already exists. Sign in instead.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters for your password.",
  EMAIL_NOT_VERIFIED: "Your email is not verified yet. We have just sent you a new link: open it, then come back and sign in here. Check your spam folder if you do not see it.",
};

type Kind = "candidate" | "employer";
const KINDS: { value: Kind; label: string; hint: string }[] = [
  { value: "candidate", label: "Practise a job", hint: "You work a simulated first week and leave with a proof page." },
  { value: "employer", label: "I am hiring", hint: "You give every applicant the same real tasks and get a ranked list." },
];

/** next is where to go after signing in: only a path inside this site, never another address. */
export function AuthForm({ mode, next, startAs = "candidate", verified = false }: { mode: "login" | "signup"; next?: string; startAs?: Kind; verified?: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>(startAs);
  // Someone who came from an employer's job link is a candidate: no need to ask.
  const fromJob = !!next?.startsWith("/j/");
  const suffix = next ? `?next=${encodeURIComponent(next)}` : "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(verified ? "Your email is verified. Sign in to continue." : null);
  // Set when a sign-in was refused because the email is not verified yet: offers to send the link again.
  const [unverified, setUnverified] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  // The link in a verification email comes back to the sign-in page, and from there to where they were going.
  const verifiedURL = () => `${window.location.origin}/login?verified=1${next ? `&next=${encodeURIComponent(next)}` : ""}`;

  async function resend() {
    if (!unverified) return;
    setResending(true);
    setError(null);
    const result = await backend().auth.resendVerificationEmail({ email: unverified, callbackURL: verifiedURL() });
    setResending(false);
    if (result.error) {
      const status = (result.error as { status?: number }).status;
      setError(status === 0 ? "We can't reach the server. Check your connection and try again." : "We can send one link a minute. Please wait a minute, then try again, or use the link we already sent.");
      return;
    }
    setUnverified(null);
    setInfo(`We sent a new link to ${unverified}. Use the newest email, then sign in here.`);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    setUnverified(null);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const auth = backend().auth;
    // Remembered for a day, so the choice survives an email check before the first sign-in.
    if (mode === "signup") document.cookie = `ps_kind=${kind}; path=/; max-age=86400; samesite=lax`;

    const result =
      mode === "signup"
        ? await auth.signUp.email({
            email,
            password,
            name: String(form.get("name")).trim(),
            callbackURL: verifiedURL(),
          })
        : await auth.signIn.email({ email, password });

    if (result.error) {
      setBusy(false);
      const code =
        (result.error as { code?: string; status?: number }).code ?? "";
      if ((result.error as { status?: number }).status === 0)
        setError(
          "We can't reach the server. Check your connection and try again.",
        );
      else {
        const notVerified = code === "EMAIL_NOT_VERIFIED" || (mode === "login" && !messages[code] && (result.error as { status?: number }).status === 403);
        if (notVerified) setUnverified(email);
        setError(notVerified ? messages.EMAIL_NOT_VERIFIED : (messages[code] ?? "Something went wrong. Please try again."));
      }
      return;
    }
    if (mode === "signup" && !result.data?.session) {
      setBusy(false);
      setInfo(`We sent a link to ${email}. Open it to verify your email, then sign in. Check your spam folder if you do not see it within a minute.`);
      return;
    }
    if (mode === "signup") {
      await fetch("/api/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind }) }).catch(() => null);
    }
    // The button keeps saying "Signing in…" until the next page shows.
    // Signing in lands on "My weeks", which sends an employer on to their jobs.
    router.push(next ?? (mode === "signup" && kind === "employer" ? "/hire" : "/dashboard"));
    router.refresh();
  }

  return (
    <AuthShell wide={mode === "signup"}>
      <h1 className="font-display text-3xl font-bold sm:text-4xl">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-slate-600">{mode === "signup" ? (fromJob ? "Free. Sign up to start the tasks for this job." : kind === "employer" ? "Free. Your first job link is ready in a few minutes." : "Free. Your first simulated week starts in a minute.") : "Sign in to continue."}</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {mode === "signup" && !fromJob && (
          <fieldset>
            <legend className="sr-only">What brings you here?</legend>
            <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              {KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  role="radio"
                  aria-checked={kind === k.value}
                  onClick={() => setKind(k.value)}
                  className={cx("rounded-lg px-3 py-2 text-sm font-semibold transition", kind === k.value ? "bg-ink text-white shadow-sm" : "text-slate-600 hover:text-ink")}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-slate-500">{KINDS.find((k) => k.value === kind)?.hint}</p>
          </fieldset>
        )}
        <div className={cx("grid gap-4", mode === "signup" && "sm:grid-cols-2")}>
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
        </div>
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
        {error && (
          <p className="pop rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {error}
            {unverified && (
              <>
                {" "}
                <button type="button" onClick={resend} disabled={resending} className="font-semibold underline underline-offset-4 disabled:opacity-60">
                  {resending ? "Sending…" : "Send the link again"}
                </button>
              </>
            )}
          </p>
        )}
        {info && <p className="pop rounded-lg bg-brand-50 px-4 py-2.5 text-sm text-brand-700">{info}</p>}
        <Button type="submit" disabled={busy} className="w-full !py-3 text-base">
          {busy ? <Spinner /> : null}
          {busy ? (mode === "signup" ? "Creating your account…" : "Signing in…") : mode === "signup" ? "Create account" : "Sign in"}
          {!busy && <ArrowDot />}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link href={`/login${suffix}`} className="font-semibold text-brand-700 hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href={`/signup${suffix}`} className="font-semibold text-brand-700 hover:underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </AuthShell>
  );
}
