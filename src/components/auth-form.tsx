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
  EMAIL_NOT_VERIFIED: "Your email is not verified yet. We have just sent you a new link: open it, then sign in here. Check your spam folder if you do not see it.",
};

type Kind = "candidate" | "employer";
const KINDS: { value: Kind; label: string; hint: string }[] = [
  { value: "candidate", label: "I want to practise a job", hint: "Work a simulated first week and get a proof page" },
  { value: "employer", label: "I am hiring", hint: "Give every applicant the same real tasks" },
];

/** next is where to go after signing in: only a path inside this site, never another address. */
export function AuthForm({ mode, next, startAs = "candidate", verified = false }: { mode: "login" | "signup"; next?: string; startAs?: Kind; verified?: boolean }) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>(startAs);
  const suffix = next ? `?next=${encodeURIComponent(next)}` : "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(verified ? "Your email is verified. Sign in to continue." : null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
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
            // The link in the verification email comes back to the sign-in page, and from there to where they were going.
            callbackURL: `${window.location.origin}/login?verified=1${next ? `&next=${encodeURIComponent(next)}` : ""}`,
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
        setError(messages[code] ?? (mode === "login" && (result.error as { status?: number }).status === 403 ? messages.EMAIL_NOT_VERIFIED : "Something went wrong. Please try again."));
      return;
    }
    if (mode === "signup" && !result.data?.session) {
      setInfo(`We sent a link to ${email}. Open it to verify your email, then sign in. Check your spam folder if you do not see it within a minute.`);
      return;
    }
    if (mode === "signup") {
      await fetch("/api/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind }) }).catch(() => null);
    }
    // Signing in lands on "My weeks", which sends an employer on to their jobs.
    router.push(next ?? (mode === "signup" && kind === "employer" ? "/hire" : "/dashboard"));
    router.refresh();
  }

  return (
    <AuthShell>
      <h1 className="font-display text-4xl font-bold">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-slate-600">{mode === "signup" ? (kind === "employer" ? "Free. Your first job link is ready in a few minutes." : "Free. Your first simulated week starts in a minute.") : "Sign in to continue."}</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        {mode === "signup" && (
          <fieldset>
            <legend className="text-sm font-medium">What brings you here?</legend>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              {KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  aria-pressed={kind === k.value}
                  onClick={() => setKind(k.value)}
                  className={cx("rounded-2xl p-3.5 text-left ring-1 transition", kind === k.value ? "bg-ink text-white ring-ink" : "ring-slate-200 hover:ring-slate-400")}
                >
                  <span className="block text-sm font-semibold">{k.label}</span>
                  <span className={cx("mt-0.5 block text-xs leading-5", kind === k.value ? "text-white/65" : "text-slate-500")}>{k.hint}</span>
                </button>
              ))}
            </div>
          </fieldset>
        )}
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
