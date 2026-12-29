import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyEmails } from "@/components/hire/copy-emails";
import { PrepareTasks } from "@/components/hire/prepare-tasks";
import { ShareLink } from "@/components/hire/share-link";
import { SiteHeader } from "@/components/site-header";
import { ArrowDot, Badge, Card, ScoreBadge } from "@/components/ui";
import { rankCandidates } from "@/lib/ranking";
import { requireUser } from "@/lib/server/auth";
import { getJob, listJobDays, listJobRuns } from "@/lib/server/data";

export const metadata: Metadata = { title: "Job", description: "The candidate link, the tasks and the ranked candidates for this job." };

async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}

export default async function JobPage({ params }: PageProps<"/hire/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const job = await getJob(user.id, id);
  if (!job) notFound();
  const [days, runs, base] = await Promise.all([listJobDays(job.id), listJobRuns(job.id), siteUrl()]);
  const ranked = rankCandidates(runs);
  const finished = ranked.filter((r) => r.proof).length;
  const emails = ranked.filter((r) => r.proof && r.email).map((r) => r.email as string);
  const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-3 pb-16 pt-4 sm:px-4 lg:px-10">
        <section className="night rise rounded-4xl p-5 text-white sm:p-8">
          <p className="text-sm text-white/55">
            <Link href="/hire" className="hover:text-white">
              Jobs
            </Link>{" "}
            / {job.role.companyName}
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold leading-[1.05] sm:text-5xl">{job.role.jobTitle}</h1>
          <p className="mt-2 text-sm text-white/70">
            {job.role.companyName} · {job.role.location} · {job.seniority} level · {job.total_days} days, the same tasks for every candidate
          </p>
          <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3 text-sm text-white/70">
            {[
              ["started", runs.length],
              ["finished", finished],
              ["still working", runs.length - finished],
            ].map(([label, value]) => (
              <div key={label as string} className="flex items-baseline gap-2">
                <dd className="font-display text-3xl font-bold text-white">{value}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-start">
          <section className="min-w-0 space-y-6">
            <PrepareTasks jobId={job.id} written={days.length} total={job.total_days} />

            <Card>
              <h2 className="font-display text-xl font-bold">Link for candidates</h2>
              <p className="mt-1 text-sm text-slate-600">Send this one link to everyone who applies. They sign up, work the tasks and you see them here.</p>
              <div className="mt-4">
                <ShareLink jobId={job.id} url={`${base}/j/${job.slug}`} open={job.status === "open"} />
              </div>
            </Card>

            <Card className="!p-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 sm:px-6 sm:pt-6">
                <h2 className="font-display text-xl font-bold">Candidates, best first</h2>
                <p className="text-xs text-slate-500">Ranked by score, then by how much of their own work they could explain.</p>
              </div>
              {ranked.length === 0 ? (
                <p className="px-5 pb-6 pt-3 text-sm text-slate-600 sm:px-6">Nobody has started yet. Candidates appear here as soon as they open the link and begin.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[40rem] text-left text-sm">
                    <thead className="border-y border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-2.5 font-semibold sm:px-6">#</th>
                        <th className="py-2.5 pr-4 font-semibold">Candidate</th>
                        <th className="py-2.5 pr-4 font-semibold">Progress</th>
                        <th className="py-2.5 pr-4 font-semibold">Score</th>
                        <th className="py-2.5 pr-4 font-semibold">Explained their work</th>
                        <th className="py-2.5 pr-5 font-semibold sm:pr-6">Work</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ranked.map((r, i) => (
                        <tr key={r.id} className="border-b border-slate-200 last:border-0">
                          <td className="px-5 py-3.5 font-mono text-xs text-slate-500 sm:px-6">{r.proof ? i + 1 : ""}</td>
                          <td className="py-3.5 pr-4">
                            <span className="font-semibold">{r.name}</span>
                            {r.email && (
                              <a href={`mailto:${r.email}`} className="block text-brand-700 underline underline-offset-4">
                                {r.email}
                              </a>
                            )}
                            <span className="block text-xs text-slate-500">Started {date(r.startedAt)}</span>
                          </td>
                          <td className="py-3.5 pr-4">
                            {r.proof ? (
                              <Badge tone="dark">Finished {date(r.proof.finishedAt)}</Badge>
                            ) : (
                              <Badge tone="lime">
                                Day {r.currentDay} of {job.total_days}
                              </Badge>
                            )}
                          </td>
                          <td className="py-3.5 pr-4">
                            {r.proof ? (
                              <span className="flex items-center gap-2">
                                <ScoreBadge score={r.proof.averageScore} />
                                {r.proof.rating && <span className="text-slate-600">{r.proof.rating}</span>}
                              </span>
                            ) : r.runningScore != null ? (
                              <span className="text-slate-600">
                                {r.runningScore} so far, {r.tasksDone} task{r.tasksDone === 1 ? "" : "s"}
                              </span>
                            ) : (
                              <span className="text-slate-400">No work yet</span>
                            )}
                          </td>
                          <td className="py-3.5 pr-4">{r.proof?.explained ? `${r.proof.explained.passed} of ${r.proof.explained.total} questions` : <span className="text-slate-400">After they finish</span>}</td>
                          <td className="py-3.5 pr-5 sm:pr-6">
                            {r.proof ? (
                              <Link href={`/proof/${r.proof.slug}`} className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-brand-700 underline underline-offset-4">
                                Open proof <ArrowDot />
                              </Link>
                            ) : (
                              <span className="text-slate-400">Not yet</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {emails.length > 0 && (
                    <div className="border-t border-slate-200 px-5 py-3.5 sm:px-6">
                      <CopyEmails emails={emails} />
                    </div>
                  )}
                </div>
              )}
            </Card>
          </section>

          <aside className="space-y-3">
            <Card>
              <h2 className="font-display text-xl font-bold">The tasks</h2>
              <p className="mt-1 text-sm text-slate-600">What every candidate is asked to do. Open one to read it.</p>
              <ol className="mt-4 space-y-4">
                {Array.from({ length: job.total_days }, (_, i) => i + 1).map((n) => {
                  const d = days.find((x) => x.day_number === n);
                  return (
                    <li key={n}>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Day {n}
                        {d ? `: ${d.plan.focus}` : ""}
                      </p>
                      {d ? (
                        <ul className="mt-1.5 space-y-2">
                          {d.plan.tasks.map((t) => (
                            <li key={t.title} className="text-sm">
                              <details>
                                <summary className="cursor-pointer font-medium">{t.title}</summary>
                                <p className="mt-1.5 whitespace-pre-line text-slate-600">{t.scenario}</p>
                                {t.data?.trim() && (
                                  <div className="mt-2 rounded-lg border border-slate-200 bg-paper p-2.5">
                                    <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-slate-500">Material they get</p>
                                    <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-slate-700">{t.data}</pre>
                                  </div>
                                )}
                                <p className="mt-1.5 text-slate-600">
                                  <span className="font-semibold text-ink">They hand in:</span> {t.deliverable}
                                </p>
                              </details>
                              <span className="text-xs text-slate-500">{t.skills.join(" · ")}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1.5 text-sm text-slate-400">Being written…</p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </Card>
          </aside>
        </div>
      </main>
    </>
  );
}
