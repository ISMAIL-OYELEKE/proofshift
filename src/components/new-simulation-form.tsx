"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SAMPLE_ADS } from "@/lib/sample-ads";
import type { Seniority } from "@/lib/schemas";
import { Button, Card, Spinner, cx } from "./ui";

const levels: { value: Seniority; label: string; hint: string }[] = [
  { value: "intern", label: "Intern", hint: "Student or NYSC" },
  { value: "graduate", label: "Graduate", hint: "0 to 1 year" },
  { value: "junior", label: "Junior", hint: "1 to 2 years" },
];

const SETUP_STEPS = ["Reading the ad…", "Setting up the company…", "Choosing the manager and team…", "Planning the tasks…"];

const lengths = [
  { value: 5, label: "Full week", hint: "5 days, ~10 tasks" },
  { value: 2, label: "Short version", hint: "2 days, 4 tasks" },
] as const;

/** One form for both sides: a person starting their own week, or an employer setting up a job for candidates. */
export function NewSimulationForm({ variant = "candidate" }: { variant?: "candidate" | "employer" }) {
  const hiring = variant === "employer";
  const [totalDays, setTotalDays] = useState<2 | 5>(5);
  const router = useRouter();
  const [mode, setMode] = useState<"ad" | "role">("ad");
  const [jobAd, setJobAd] = useState("");
  const [seniority, setSeniority] = useState<Seniority>("graduate");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // While the company is being built, walk through what is happening.
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((n) => Math.min(n + 1, SETUP_STEPS.length - 1)), 3500);
    return () => clearInterval(t);
  }, [busy]);

  async function start() {
    setStep(0);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(hiring ? "/api/jobs" : "/api/simulations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(hiring ? { mode, jobAd, seniority, totalDays } : { mode, jobAd, seniority }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
      router.push(hiring ? `/hire/${body.id}` : `/sim/${body.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="rise mt-4">
      <Card>
        <div className="inline-flex rounded-lg bg-slate-100 p-1 text-sm font-medium">
          {(
            [
              ["ad", "Paste a job ad"],
              ["role", "Just type the role"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setMode(value);
                setJobAd("");
              }}
              className={cx("rounded-lg px-4 py-2 transition", mode === value ? "bg-ink text-white" : "text-slate-600 hover:text-ink")}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "ad" ? (
          <>
            <label htmlFor="job-ad" className="mt-3 block text-sm font-semibold">
              Job ad
            </label>
            <textarea
              id="job-ad"
              value={jobAd}
              onChange={(e) => setJobAd(e.target.value)}
              rows={4}
              placeholder="Paste the job title, company, responsibilities and requirements…"
              className="field mt-2 text-sm"
            />
            <div className="mt-3">
              <p className="text-xs font-medium text-slate-500">No ad handy? Try a sample:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SAMPLE_ADS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => {
                      setJobAd(s.text);
                      setSeniority(s.seniority);
                    }}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-lime hover:text-ink"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <label htmlFor="role" className="mt-3 block text-sm font-semibold">
              {hiring ? "The role you are hiring for" : "The role you\u2019re aiming for"}
            </label>
            <input
              id="role"
              value={jobAd}
              onChange={(e) => setJobAd(e.target.value)}
              maxLength={300}
              placeholder="e.g. Junior data analyst at a Lagos fintech"
              className="field mt-2 text-sm"
            />
            <p className="mt-2 text-xs text-slate-500">{hiring ? "We\u2019ll write a typical job ad for this role and build the tasks from it." : "We\u2019ll write a typical job ad for this role and build your week from it."}</p>
          </>
        )}
        <div className={cx("mt-4 grid gap-4 border-t border-slate-200 pt-4", hiring && "sm:grid-cols-[3fr_2fr]")}>
          <div>
            <p className="text-sm font-semibold">{hiring ? "Level you are hiring at" : "Your level"}</p>
            <div role="radiogroup" className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
              {levels.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  role="radio"
                  aria-checked={seniority === l.value}
                  onClick={() => setSeniority(l.value)}
                  className={cx("rounded-lg px-2 py-1.5 text-center transition", seniority === l.value ? "bg-ink text-white shadow-sm" : "text-slate-600 hover:text-ink")}
                >
                  <span className="block text-sm font-semibold">{l.label}</span>
                  <span className={cx("block text-[0.7rem] leading-4", seniority === l.value ? "text-white/65" : "text-slate-500")}>{l.hint}</span>
                </button>
              ))}
            </div>
          </div>
          {hiring && (
            <div>
              <p className="text-sm font-semibold">Length, the same for every candidate</p>
              <div role="radiogroup" className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                {lengths.map((l) => (
                  <button
                    key={l.value}
                    type="button"
                    role="radio"
                    aria-checked={totalDays === l.value}
                    onClick={() => setTotalDays(l.value)}
                    className={cx("rounded-lg px-2 py-1.5 text-center transition", totalDays === l.value ? "bg-ink text-white shadow-sm" : "text-slate-600 hover:text-ink")}
                  >
                    <span className="block text-sm font-semibold">{l.label}</span>
                    <span className={cx("block text-[0.7rem] leading-4", totalDays === l.value ? "text-white/65" : "text-slate-500")}>{l.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {error && <p className="pop mt-4 rounded-2xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
      <Button onClick={start} disabled={busy || jobAd.trim().length < (mode === "ad" ? 80 : 4)} className="mt-4 w-full py-3 text-base">
        {busy ? (
          <>
            <Spinner /> {SETUP_STEPS[step]}
          </>
        ) : (
          hiring ? "Set up this job" : "Start my first week"
        )}
      </Button>
      {busy && (
        <div className="mt-3 flex gap-1.5" aria-hidden>
          {SETUP_STEPS.map((s, i) => (
            <span key={s} className={cx("h-1.5 flex-1 rounded-full transition-colors duration-500", i <= step ? "bg-brand-500" : "bg-slate-200")} />
          ))}
        </div>
      )}
      </Card>
    </div>
  );
}
