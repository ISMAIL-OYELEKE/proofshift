import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyLinkButton } from "@/components/copy-link-button";
import { Badge, Card, Logo, ScoreBadge } from "@/components/ui";
import { getUser } from "@/lib/server/auth";
import { getProofBySlug } from "@/lib/server/data";
import { FileList } from "@/components/workspace/file-hand-in";
import { describeSignals, revisionGrowth } from "@/lib/growth";
import { codeMatches, formatCode } from "@/lib/server/proof";
import type { ProofSnapshot } from "@/lib/schemas";
import { FOLLOWUP_LATE_SECONDS, FOLLOWUP_SECONDS } from "@/lib/followup";
import { PublishToggle } from "@/components/publish-toggle";

async function load(slug: string) {
  const proof = await getProofBySlug(slug);
  if (!proof) return null;
  // An unpublished proof exists only for its owner.
  const viewer = await getUser().catch(() => null);
  const isOwner = viewer?.id === proof.owner_id;
  if (!proof.published && !isOwner) return null;
  const snapshot = proof.snapshot as ProofSnapshot;
  return { proof, snapshot, isOwner, intact: codeMatches(snapshot, proof.verification_code) };
}

export async function generateMetadata({ params }: PageProps<"/proof/[slug]">): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return { title: "Proof not found" };
  if (!data.proof.published) return { title: "Proof (not published)", robots: { index: false } };
  const { snapshot } = data;
  const title = `${snapshot.candidateName}: ${snapshot.role.jobTitle} proof of work`;
  const description = `${snapshot.finalReview.rating} rating across a 5-day simulated first week. Average score ${snapshot.averageScore}/100.`;
  return { title, description, openGraph: { title, description } };
}

export default async function ProofPage({ params }: PageProps<"/proof/[slug]">) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  // Only the owner gets a way back into the app; employers see the page as it is.
  const { proof, snapshot: s, intact, isOwner } = data;
  const fr = s.finalReview;
  const ex = s.explained;

  const growth = revisionGrowth(s.days.flatMap((d) => d.tasks.map((t) => ({ revisedFrom: t.revisedFrom ?? null, score: t.score }))));
  const issued = new Date(s.issuedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <div className="flex items-center justify-between gap-4">
        <Link href="/">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          {isOwner && (
            <Link href={`/sim/${proof.simulation_id}`} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-ink">
              Back to my week
            </Link>
          )}
          {proof.published && <CopyLinkButton />}
        </div>
      </div>

      {isOwner && <PublishToggle slug={proof.slug} published={proof.published} />}

      <Card className="mt-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Proof of work · simulated first week</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{s.candidateName}</h1>
        <p className="mt-1 text-lg text-slate-700">
          {s.role.jobTitle} · {s.role.companyName}
          {s.role.companyIsFictional ? " (simulated company)" : ""}
        </p>
        <p className="text-sm text-slate-500">
          {s.role.industry} · {s.role.location} · {s.seniority} level · completed {issued}
        </p>

        <div className={`mt-6 grid gap-3 ${ex ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Overall rating</p>
            <p className="mt-1 text-xl font-bold">{fr.rating}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Average task score</p>
            <p className="mt-1 text-xl font-bold">{s.averageScore}/100</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Growth after feedback</p>
            {growth ? (
              <>
                <p className="mt-1 text-xl font-bold">
                  <span className={growth.gain >= 0 ? "text-brand-700" : "text-rose-600"}>
                    {growth.gain >= 0 ? "+" : ""}
                    {growth.gain} points
                  </span>
                </p>
                <p className="text-xs text-slate-500">
                  average on {growth.count} revised task{growth.count === 1 ? "" : "s"}
                </p>
              </>
            ) : (
              <p className="mt-1 text-xl font-bold">No revisions</p>
            )}
          </div>
          {ex && (
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Explained their work</p>
              <p className="mt-1 text-xl font-bold">
                <span className={ex.failed * 3 >= ex.total && ex.total > 0 ? "text-rose-600" : ex.passed * 3 >= ex.total * 2 ? "text-brand-700" : "text-amber-700"}>
                  {ex.passed} of {ex.total}
                </span>
              </p>
              <p className="text-xs text-slate-500">surprise questions answered well{ex.failed > 0 ? ` · ${ex.failed} not answered` : ""}</p>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm">
          {intact ? <Badge tone="green">Verified</Badge> : <Badge tone="red">Record changed</Badge>}
          <span className="text-slate-600">
            Verification code <span className="font-mono font-semibold text-ink">{formatCode(proof.verification_code)}</span>
          </span>
          <span className="text-slate-500">
            {intact ? "· Issued by ProofShift and unchanged since." : "· This record no longer matches what ProofShift issued."}
          </span>
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="text-lg font-semibold">Manager&apos;s review</h2>
        <p className="mt-1 text-sm text-slate-500">
          {s.role.managerName}, {s.role.managerTitle} (AI manager persona)
        </p>
        <blockquote className="mt-4 border-l-4 border-brand-500 pl-4 text-slate-700">{fr.reference}</blockquote>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Strengths</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {fr.strengths.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Growth areas</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {fr.growthAreas.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="text-lg font-semibold">Skills demonstrated</h2>
        <ul className="mt-4 space-y-4">
          {fr.skillLevels.map((k) => (
            <li key={k.skill}>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{k.skill}</span>
                <span className="text-slate-500">{k.level}/5</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-brand-500" style={{ width: `${(k.level / 5) * 100}%` }} />
              </div>
              <p className="mt-1 text-xs text-slate-500">{k.evidence}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-6">
        <h2 className="text-lg font-semibold">The work</h2>
        <p className="mt-1 text-sm text-slate-500">Every task from the week. Click a task to read the candidate&apos;s own submission. Two scores (like 50 → 75) mean the task was revised once after the manager&apos;s feedback. Time on task and typed versus pasted text are recorded by the browser and shown as plain facts. After each review the manager asked a surprise question about the candidate&apos;s own answer, to be answered within 90 seconds with pasting turned off. Each answer is marked on whether it explains their work; a task whose question was not really answered can score at most 50.</p>
        <div className="mt-4 space-y-6">
          {s.days.map((d) => (
            <div key={d.day}>
              <p className="text-sm font-semibold">
                Day {d.day} · <span className="font-normal text-slate-600">{d.focus}</span>
              </p>
              <ul className="mt-2 space-y-2">
                {d.tasks.map((t) => (
                  <li key={t.title}>
                    <details className="group rounded-xl ring-1 ring-slate-200">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3">
                        <span className="text-sm font-medium">{t.title}</span>
                        <span className="flex shrink-0 items-center gap-2">
                          {t.followUp?.grade === "fail" && <Badge tone="red">Couldn&apos;t explain</Badge>}
                          {t.revisedFrom != null && (
                            <span className="text-xs text-slate-500" title="First attempt, then revised after the manager's feedback">
                              {t.revisedFrom} →
                            </span>
                          )}
                          <ScoreBadge score={t.score} />
                          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="size-4 text-slate-400 transition-transform group-open:rotate-180">
                            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
                          </svg>
                        </span>
                      </summary>
                      <div className="border-t border-slate-200 p-3">
                        <p className="text-xs text-slate-500">Brief: {t.deliverable}</p>
                        {t.signals && <p className="mt-1 text-xs text-slate-500">How it was made: {describeSignals(t.signals, (t.files?.length ?? 0) > 0)}</p>}
                        {t.cappedFrom != null && (
                          <p className="mt-1 text-xs text-rose-700">
                            The work itself scored {t.cappedFrom}. It counts as {t.score} because the candidate did not explain it when asked.
                          </p>
                        )}
                        {t.submission && (
                          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-sm text-slate-700">{t.submission}</pre>
                        )}
                        {t.files && t.files.length > 0 && <FileList files={t.files} baseHref={proof.published ? `/proof/${proof.slug}/files` : "/api/files"} />}
                        {t.followUp && (
                          <div className="mt-3 rounded-lg bg-amber-50 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Surprise follow-up from the manager</p>
                              {t.followUp.grade === "pass" && <Badge tone="green">Explained their work</Badge>}
                              {t.followUp.grade === "weak" && <Badge tone="amber">Partly explained</Badge>}
                              {t.followUp.grade === "fail" && <Badge tone="red">Not explained</Badge>}
                            </div>
                            <p className="mt-1 text-sm font-medium">{t.followUp.question}</p>
                            <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{t.followUp.answer ?? "Not answered"}</p>
                            {t.followUp.note && <p className="mt-1 text-xs italic text-slate-600">{t.followUp.note}</p>}
                            {t.followUp.seconds != null && t.followUp.answer === "(no answer)" && (
                              <p className="mt-1 text-xs text-slate-500">No answer within the {FOLLOWUP_SECONDS} seconds</p>
                            )}
                            {t.followUp.seconds != null && t.followUp.answer !== "(no answer)" && (
                              <p className="mt-1 text-xs text-slate-500">
                                Typed in {t.followUp.seconds}s{t.followUp.seconds > FOLLOWUP_LATE_SECONDS ? ", after the 90-second limit" : ""}, pasting turned off
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="text-lg font-semibold">Next steps</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          {fr.nextSteps.map((n) => (
            <li key={n.step}>
              <span className="font-medium">{n.step}</span> <span className="text-slate-500">· {n.resource}</span>
            </li>
          ))}
        </ul>
      </Card>

      <p className="mt-8 text-center text-xs text-slate-500">
        ProofShift simulates a realistic first week from a real job ad. Tasks and reviews are AI-generated; the submissions are the candidate&apos;s own work.{" "}
        <Link href="/" className="font-medium text-brand-700">
          Try it yourself
        </Link>
      </p>
    </main>
  );
}
