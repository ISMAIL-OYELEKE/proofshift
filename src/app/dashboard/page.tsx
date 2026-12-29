import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { CountUp } from "@/components/motion";
import { ArrowDot, Badge, ButtonLink, ScoreRing, cx } from "@/components/ui";
import { requireUser } from "@/lib/server/auth";
import { getAccountKind, listProofSummaries, listSimulations, setAccountKind } from "@/lib/server/data";

export const metadata: Metadata = { title: "My weeks", description: "Your simulated first weeks, their scores and your proof pages." };

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const [sims, proofs, savedKind] = await Promise.all([listSimulations(user.id), listProofSummaries(user.id), getAccountKind(user.id).catch(() => null)]);
  // Someone who chose "I am hiring" at sign-up but had to confirm their email
  // first arrives here with the choice still in a cookie: save it now.
  let kind = savedKind;
  if (!kind && (await cookies()).get("ps_kind")?.value === "employer") {
    kind = "employer";
    await setAccountKind(user.id, "employer").catch(() => null);
  }
  // Signing in lands here. An employer goes on to their jobs, unless they asked for their own weeks.
  if (kind === "employer" && !(await searchParams).stay) redirect("/hire");
  const scores = [...proofs.values()].map((p) => p.averageScore).filter((n): n is number => typeof n === "number");
  const completed = sims.filter((s) => s.status === "completed").length;
  const open = sims.find((s) => s.status !== "completed");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-4 pb-16 pt-10 sm:px-6 lg:px-10">
        <section className="rise flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">My weeks</p>
            <h1 className="font-display mt-3 text-4xl font-bold leading-none sm:text-6xl">Hi{user.name ? `, ${user.name.split(" ")[0]}` : ""}</h1>
          </div>
          {open ? (
            <ButtonLink href={`/sim/${open.id}`} className="!px-5 !py-3 text-base">
              Continue Day {open.current_day} <ArrowDot />
            </ButtonLink>
          ) : (
            <ButtonLink href="/new" className="!px-5 !py-3 text-base">
              Start a new week <ArrowDot />
            </ButtonLink>
          )}
        </section>

        {sims.length > 0 && (
          <dl className="rise mt-8 flex flex-wrap gap-x-10 gap-y-3 border-y border-slate-300 py-4 text-sm text-slate-600">
            {[
              ["Weeks started", sims.length, ""],
              ["Completed", completed, ""],
              ["Best average", scores.length ? Math.max(...scores) : null, "/100"],
            ].map(([label, value, suffix]) => (
              <div key={label as string} className="flex items-baseline gap-2">
                <dd className="font-display text-2xl font-bold text-ink">
                  {value == null ? "none yet" : <CountUp to={value as number} />}
                  {value != null && suffix}
                </dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
        )}

        {sims.length === 0 ? (
          <div className="rise mt-8 rounded-3xl bg-white p-8 ring-1 ring-slate-200 sm:p-10">
            <h2 className="font-display text-2xl font-bold">No weeks yet</h2>
            <p className="mt-2 max-w-md text-slate-600">Paste a job ad you&apos;re interested in, or try one of our sample Nigerian job ads.</p>
            <ButtonLink href="/new" variant="dark" className="mt-6">
              Start your first week <ArrowDot />
            </ButtonLink>
          </div>
        ) : (
          <ul className="mt-8 space-y-3">
            {sims.map((s, i) => {
              const proof = proofs.get(s.id);
              const done = s.status === "completed";
              return (
                <li key={s.id} className="rise" style={{ animationDelay: `${60 + i * 50}ms` }}>
                  <div className="lift grid gap-4 rounded-3xl bg-white p-5 ring-1 ring-slate-200 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
                    <Link href={`/sim/${s.id}`} className="block min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Badge tone={done ? "dark" : "lime"}>{done ? "Completed" : `Day ${s.current_day} of ${s.total_days ?? 5}`}</Badge>
                        {s.job_id && <Badge>For an employer</Badge>}
                        <span className="text-xs text-slate-500">{new Date(done && proof ? proof.created_at : s.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                      </div>
                      <h2 className="font-display mt-3 text-xl font-bold leading-tight sm:text-2xl">{s.role.jobTitle}</h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {s.role.companyName}, {s.role.location}
                      </p>
                      {!done && (
                        <div className="mt-4 flex max-w-xs gap-1" aria-label={`Day ${s.current_day} of ${s.total_days ?? 5}`}>
                          {Array.from({ length: s.total_days ?? 5 }, (_, k) => k + 1).map((n) => (
                            <span key={n} className={cx("h-1.5 flex-1", n < s.current_day ? "bg-ink" : n === s.current_day ? "bg-lime-deep" : "bg-slate-200")} />
                          ))}
                        </div>
                      )}
                    </Link>
                    {proof ? (
                      <div className="flex items-center gap-4 border-t border-slate-200 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                        {proof.averageScore != null && <ScoreRing score={proof.averageScore} size={56} stroke={6} />}
                        <div className="text-sm">
                          {proof.rating && <p className="font-semibold">{proof.rating}</p>}
                          <Link href={`/proof/${proof.slug}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-700 underline underline-offset-4">
                            {proof.published ? "View proof" : "Proof (unpublished)"} <ArrowDot />
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <Link href={`/sim/${s.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 underline underline-offset-4">
                        Open week <ArrowDot />
                      </Link>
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
