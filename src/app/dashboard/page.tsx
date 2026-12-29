import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { CountUp } from "@/components/motion";
import { ArrowDot, Badge, ButtonLink, ScoreRing, cx } from "@/components/ui";
import { requireUser } from "@/lib/server/auth";
import { listProofSummaries, listSimulations } from "@/lib/server/data";

export const metadata: Metadata = { title: "My weeks" };

export default async function Dashboard() {
  const user = await requireUser();
  const [sims, proofs] = await Promise.all([listSimulations(user.id), listProofSummaries(user.id)]);
  const scores = [...proofs.values()].map((p) => p.averageScore).filter((n): n is number => typeof n === "number");
  const completed = sims.filter((s) => s.status === "completed").length;
  const open = sims.find((s) => s.status !== "completed");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-16 pt-4 sm:px-4">
        <section className="night rise relative isolate overflow-hidden rounded-4xl p-6 text-white sm:p-10">
          <div className="grid-lines absolute inset-0 -z-10" />
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/50">• My weeks</p>
              <h1 className="font-display mt-3 text-4xl font-bold leading-none sm:text-6xl">Hi{user.name ? `, ${user.name.split(" ")[0]}` : ""}</h1>
              <p className="mt-3 text-white/70">Your simulated first weeks.</p>
            </div>
            {open ? (
              <ButtonLink href={`/sim/${open.id}`} className="group !py-2.5 !pl-6 !pr-2.5">
                Continue Day {open.current_day} <ArrowDot className="size-8" />
              </ButtonLink>
            ) : (
              <ButtonLink href="/new" className="group !py-2.5 !pl-6 !pr-2.5">
                Start a new week <ArrowDot className="size-8" />
              </ButtonLink>
            )}
          </div>
          {sims.length > 0 && (
            <dl className="mt-8 grid grid-cols-3 gap-2 sm:max-w-xl sm:gap-3">
              {[
                ["Weeks started", sims.length, ""],
                ["Completed", completed, ""],
                ["Best average", scores.length ? Math.max(...scores) : null, "/100"],
              ].map(([label, value, suffix]) => (
                <div key={label as string} className="rounded-3xl bg-white/8 p-4 ring-1 ring-white/10">
                  <dt className="text-[11px] font-medium text-white/55 sm:text-xs">{label}</dt>
                  <dd className="font-display mt-1 text-2xl font-bold sm:text-3xl">
                    {value == null ? "–" : <CountUp to={value as number} />}
                    {value != null && suffix && <span className="text-base font-medium text-white/50">{suffix}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {sims.length === 0 ? (
          <div className="rise mt-6 rounded-4xl bg-white p-10 text-center ring-1 ring-slate-200">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-lime">
              <svg viewBox="0 0 20 20" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M10 4v12M4 10h12" />
              </svg>
            </span>
            <h2 className="font-display mt-5 text-2xl font-bold">No weeks yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">Paste a job ad you&apos;re interested in, or try one of our sample Nigerian job ads.</p>
            <ButtonLink href="/new" variant="dark" className="mt-6">
              Start your first week
            </ButtonLink>
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sims.map((s, i) => {
              const proof = proofs.get(s.id);
              const done = s.status === "completed";
              return (
                <li key={s.id} className="rise" style={{ animationDelay: `${80 + i * 60}ms` }}>
                  <div className="lift flex h-full flex-col rounded-4xl bg-white p-5 ring-1 ring-slate-200/80 sm:p-6">
                    <Link href={`/sim/${s.id}`} className="block flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={done ? "dark" : "lime"}>{done ? "Completed" : `Day ${s.current_day} of 5`}</Badge>
                        <span className="text-xs text-slate-500">{new Date(done && proof ? proof.created_at : s.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                      </div>
                      <div className="mt-5 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <h2 className="font-display text-xl font-bold leading-tight">{s.role.jobTitle}</h2>
                          <p className="mt-1 text-sm text-slate-600">
                            {s.role.companyName} · {s.role.location}
                          </p>
                        </div>
                        {proof?.averageScore != null && <ScoreRing score={proof.averageScore} size={60} stroke={6} />}
                      </div>
                      {!done && (
                        <div className="mt-6 flex gap-1.5" aria-label={`Day ${s.current_day} of 5`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <span key={n} className={cx("h-2 flex-1 rounded-full", n < s.current_day ? "bg-ink" : n === s.current_day ? "bg-lime-deep" : "bg-slate-200")} />
                          ))}
                        </div>
                      )}
                    </Link>
                    {proof && (
                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <p className="text-sm text-slate-600">
                          {proof.rating && <span className="font-semibold text-ink">{proof.rating}</span>}
                          {proof.averageScore != null && <span> · {proof.averageScore}/100</span>}
                        </p>
                        <Link href={`/proof/${proof.slug}`} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:underline">
                          {proof.published ? "View proof" : "Proof (unpublished)"} <ArrowDot className="size-5" />
                        </Link>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
