"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SAMPLE_ADS } from "@/lib/sample-ads";
import type { Seniority } from "@/lib/schemas";
import { Button, Card, Spinner, cx } from "./ui";

const levels: { value: Seniority; label: string; hint: string }[] = [
  { value: "intern", label: "Intern", hint: "Still studying or NYSC" },
  { value: "graduate", label: "Graduate", hint: "0–1 year" },
  { value: "junior", label: "Junior", hint: "1–2 years" },
];

export function NewSimulationForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"ad" | "role">("ad");
  const [jobAd, setJobAd] = useState("");
  const [seniority, setSeniority] = useState<Seniority>("graduate");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/simulations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode, jobAd, seniority }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
      router.push(`/sim/${body.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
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
              className={cx("rounded-md px-3 py-1.5 transition", mode === value ? "bg-white shadow-sm" : "text-slate-600 hover:text-ink")}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "ad" ? (
          <>
            <label htmlFor="job-ad" className="mt-4 block text-sm font-semibold">
              Job ad
            </label>
            <textarea
              id="job-ad"
              value={jobAd}
              onChange={(e) => setJobAd(e.target.value)}
              rows={12}
              placeholder="Paste the job title, company, responsibilities and requirements…"
              className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-brand-600 focus:outline-none"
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
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-brand-100 hover:text-brand-700"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <label htmlFor="role" className="mt-4 block text-sm font-semibold">
              The role you&apos;re aiming for
            </label>
            <input
              id="role"
              value={jobAd}
              onChange={(e) => setJobAd(e.target.value)}
              maxLength={300}
              placeholder="e.g. Junior data analyst at a Lagos fintech"
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
            />
            <p className="mt-2 text-xs text-slate-500">We&apos;ll write a typical job ad for this role and build your week from it.</p>
          </>
        )}
      </Card>

      <Card>
        <p className="text-sm font-semibold">Your level</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {levels.map((l) => (
            <button
              key={l.value}
              type="button"
              onClick={() => setSeniority(l.value)}
              className={cx(
                "rounded-lg p-3 text-left ring-1 transition",
                seniority === l.value ? "bg-brand-50 ring-2 ring-brand-600" : "ring-slate-200 hover:ring-slate-400",
              )}
            >
              <span className="block text-sm font-semibold">{l.label}</span>
              <span className="block text-xs text-slate-500">{l.hint}</span>
            </button>
          ))}
        </div>
      </Card>

      {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <Button onClick={start} disabled={busy || jobAd.trim().length < (mode === "ad" ? 80 : 4)} className="w-full py-3 text-base">
        {busy ? (
          <>
            <Spinner /> Reading the ad and setting up your company…
          </>
        ) : (
          "Start my first week"
        )}
      </Button>
    </div>
  );
}
