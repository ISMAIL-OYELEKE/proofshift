import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JoinButton } from "@/components/hire/join-button";
import { SiteHeader } from "@/components/site-header";
import { ArrowDot, ButtonLink, Card } from "@/components/ui";
import { getUser } from "@/lib/server/auth";
import { getJobBySlug, getJobRun } from "@/lib/server/data";

export async function generateMetadata({ params }: PageProps<"/j/[slug]">): Promise<Metadata> {
  const job = await getJobBySlug((await params).slug).catch(() => null);
  if (!job) return { title: "Job not found" };
  const title = `${job.role.jobTitle} at ${job.role.companyName}: work sample`;
  return { title, description: `${job.role.companyName} asks every applicant to work the same ${job.total_days} days of real tasks. Start here.`, robots: { index: false } };
}

/** The page a candidate lands on from an employer's link: what they are being asked to do, and the start button. */
export default async function JoinPage({ params }: PageProps<"/j/[slug]">) {
  const { slug } = await params;
  const job = await getJobBySlug(slug);
  if (!job) notFound();
  const user = await getUser();
  const mine = user ? await getJobRun(user.id, job.id) : null;
  const isOwner = user?.id === job.owner_id;
  const closed = job.status !== "open" && !mine;
  const tasks = job.role.weekPlan?.reduce((n, d) => n + d.tasks.length, 0);
  const facts = [
    [`${job.total_days} days of tasks`, `${tasks ? `${tasks} tasks` : "Real tasks"} from this job, with the material to do them. Work at your own pace and come back any time.`],
    ["An honest review each time", `${job.role.manager.name.split(" ")[0]}, your manager in the simulation, scores every task and tells you what to improve. You can revise once.`],
    ["One surprise question per task", "After you hand in, you get 90 seconds to explain a choice you made, typed, with no pasting. It shows the work is yours."],
    ["The same for everyone", "Every applicant gets exactly these tasks, so you are compared on the work and nothing else."],
  ];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-4 pb-16 pt-10 sm:px-6 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          <section className="rise">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Work sample for {job.role.companyName}
              {job.role.companyIsFictional ? " (simulated company)" : ""}
            </p>
            <h1 className="font-display mt-4 text-4xl font-bold leading-[1.02] sm:text-6xl">{job.role.jobTitle}</h1>
            <p className="mt-4 max-w-xl text-lg leading-8 text-slate-600">
              Instead of judging your CV, this employer wants to see you do the job. Work {job.total_days} days of real tasks for this role and they see your result next to every other applicant&apos;s.
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {job.role.location} · {job.seniority} level
            </p>

            <div className="mt-8">
              {isOwner ? (
                <Card>
                  <p className="font-semibold">This is your own job.</p>
                  <p className="mt-1 text-sm text-slate-600">Candidates see this page when they open your link.</p>
                  <ButtonLink href={`/hire/${job.id}`} variant="dark" className="mt-4">
                    Back to the job <ArrowDot />
                  </ButtonLink>
                </Card>
              ) : closed ? (
                <Card>
                  <p className="font-semibold">This job is closed to new candidates.</p>
                  <p className="mt-1 text-sm text-slate-600">The employer is no longer taking new work samples for this role.</p>
                </Card>
              ) : user ? (
                <JoinButton slug={job.slug} label={mine ? (mine.status === "completed" ? "Open my finished work" : `Continue Day ${mine.current_day}`) : "Start the tasks"} />
              ) : (
                <div className="flex flex-wrap gap-3">
                  <ButtonLink href={`/signup?next=/j/${job.slug}`} className="!px-5 !py-3 text-base">
                    Create a free account to start <ArrowDot />
                  </ButtonLink>
                  <ButtonLink href={`/login?next=/j/${job.slug}`} variant="secondary" className="!px-5 !py-3 text-base">
                    I have an account
                  </ButtonLink>
                </div>
              )}
              <p className="mt-4 max-w-xl text-sm text-slate-500">Free. Your scores, your answers, your final review and your email address are shared with this employer, so they can contact you. Your email is never shown on your public proof page. You also keep a proof page of your own.</p>
            </div>
          </section>

          <ol className="rise border-t border-slate-300" style={{ animationDelay: "80ms" }}>
            {facts.map(([title, body], i) => (
              <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-x-2 border-b border-slate-300 py-5">
                <span className="font-mono text-xs leading-7 text-slate-500">0{i + 1}</span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </main>
    </>
  );
}
