import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { ArrowDot, Badge, ButtonLink } from "@/components/ui";
import { requireUser } from "@/lib/server/auth";
import { countRunsByJob, listJobs } from "@/lib/server/data";

export const metadata: Metadata = { title: "Jobs", description: "Your jobs, their candidate links and ranked results." };

export default async function HirePage() {
  const user = await requireUser();
  const jobs = await listJobs(user.id);
  const counts = await countRunsByJob(jobs.map((j) => j.id));
  const started = [...counts.values()].reduce((a, c) => a + c.started, 0);
  const finished = [...counts.values()].reduce((a, c) => a + c.finished, 0);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-4 pb-16 pt-10 sm:px-6 lg:px-10">
        <section className="rise flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Hiring</p>
            <h1 className="font-display mt-3 text-4xl font-bold leading-none sm:text-6xl">Your jobs</h1>
          </div>
          <ButtonLink href="/hire/new" className="!px-5 !py-3 text-base">
            Set up a job <ArrowDot />
          </ButtonLink>
        </section>

        {jobs.length > 0 && (
          <dl className="rise mt-8 flex flex-wrap gap-x-10 gap-y-3 border-y border-slate-300 py-4 text-sm text-slate-600">
            {[
              ["Jobs", jobs.length],
              ["Candidates started", started],
              ["Finished", finished],
            ].map(([label, value]) => (
              <div key={label as string} className="flex items-baseline gap-2">
                <dd className="font-display text-2xl font-bold text-ink">{value}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
        )}

        {jobs.length === 0 ? (
          <div className="rise mt-8 rounded-3xl bg-white p-8 ring-1 ring-slate-200 sm:p-10">
            <h2 className="font-display text-2xl font-bold">No jobs yet</h2>
            <p className="mt-2 max-w-xl text-slate-600">Paste a job ad and get one link to send to applicants. Each of them works the same real tasks, and you get a ranked list with their work behind every score.</p>
            <ButtonLink href="/hire/new" variant="dark" className="mt-6">
              Set up your first job <ArrowDot />
            </ButtonLink>
          </div>
        ) : (
          <ul className="mt-8 space-y-3">
            {jobs.map((j, i) => {
              const c = counts.get(j.id) ?? { started: 0, finished: 0 };
              return (
                <li key={j.id} className="rise" style={{ animationDelay: `${60 + i * 50}ms` }}>
                  <Link href={`/hire/${j.id}`} className="lift grid gap-4 rounded-3xl bg-white p-5 ring-1 ring-slate-200 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Badge tone={j.status === "open" ? "lime" : "dark"}>{j.status === "open" ? "Open" : "Closed"}</Badge>
                        <span className="text-xs text-slate-500">
                          {j.total_days} days · set up {new Date(j.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                        </span>
                      </div>
                      <h2 className="font-display mt-3 text-xl font-bold leading-tight sm:text-2xl">{j.role.jobTitle}</h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {j.role.companyName}, {j.role.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-6 border-t border-slate-200 pt-4 text-sm sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                      <p>
                        <span className="font-display block text-2xl font-bold">{c.started}</span>
                        <span className="text-slate-600">started</span>
                      </p>
                      <p>
                        <span className="font-display block text-2xl font-bold">{c.finished}</span>
                        <span className="text-slate-600">finished</span>
                      </p>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-brand-700 underline underline-offset-4">
                        Open <ArrowDot />
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
