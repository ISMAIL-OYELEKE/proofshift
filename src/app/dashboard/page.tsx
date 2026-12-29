import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Badge, ButtonLink, Card } from "@/components/ui";
import { requireUser } from "@/lib/server/auth";
import { listProofSummaries, listSimulations } from "@/lib/server/data";

export const metadata: Metadata = { title: "My weeks" };

export default async function Dashboard() {
  const user = await requireUser();
  const [sims, proofs] = await Promise.all([listSimulations(user.id), listProofSummaries(user.id)]);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Hi{user.name ? `, ${user.name.split(" ")[0]}` : ""}</h1>
            <p className="mt-1 text-slate-600">Your simulated first weeks.</p>
          </div>
          <ButtonLink href="/new">Start a new week</ButtonLink>
        </div>

        {sims.length === 0 ? (
          <Card className="mt-8 text-center">
            <h2 className="font-semibold">No weeks yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">Paste a job ad you&apos;re interested in, or try one of our sample Nigerian job ads.</p>
            <ButtonLink href="/new" className="mt-5">
              Start your first week
            </ButtonLink>
          </Card>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sims.map((s) => {
              const proof = proofs.get(s.id);
              return (
                <li key={s.id}>
                  <Card className="flex h-full flex-col transition hover:ring-brand-500">
                    <Link href={`/sim/${s.id}`} className="block flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={s.status === "completed" ? "green" : "slate"}>{s.status === "completed" ? "Completed" : `Day ${s.current_day} of 5`}</Badge>
                        <span className="text-xs text-slate-500">{new Date(s.status === "completed" && proof ? proof.created_at : s.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                      </div>
                      <h2 className="mt-3 font-semibold">{s.role.jobTitle}</h2>
                      <p className="text-sm text-slate-600">
                        {s.role.companyName} · {s.role.location}
                      </p>
                    </Link>
                    {proof && (
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                        <p className="text-sm text-slate-600">
                          {proof.rating && <span className="font-semibold text-ink">{proof.rating}</span>}
                          {proof.averageScore != null && <span> · {proof.averageScore}/100</span>}
                        </p>
                        <Link href={`/proof/${proof.slug}`} className="text-sm font-semibold text-brand-700 hover:underline">
                          {proof.published ? "View proof" : "Proof (unpublished)"}
                        </Link>
                      </div>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
