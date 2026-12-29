import { userOr401 } from "@/lib/server/auth";
import { countAllSimulationsSince, countJobRuns, getJobBySlug, getJobRun, insertJobRun } from "@/lib/server/data";
import { LIMITS } from "@/lib/server/limits";

/** A candidate starts an employer's job from its share link. One run per candidate; coming back reopens it. */
export async function POST(_request: Request, ctx: RouteContext<"/api/join/[slug]">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { slug } = await ctx.params;
  const job = await getJobBySlug(slug);
  if (!job) return Response.json({ error: "This link does not match any job." }, { status: 404 });

  const mine = await getJobRun(user.id, job.id);
  if (mine) return Response.json({ id: mine.id });
  if (job.owner_id === user.id) return Response.json({ error: "This is your own job. Share the link with candidates, or open it in another account to try it." }, { status: 409 });
  if (job.status !== "open") return Response.json({ error: "This job is closed to new candidates." }, { status: 409 });
  if ((await countJobRuns(job.id)) >= LIMITS.candidatesPerJob) {
    return Response.json({ error: "This job has reached its limit of candidates." }, { status: 429 });
  }
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if ((await countAllSimulationsSince(since)) >= LIMITS.simulationsPerDayEveryone) {
    return Response.json({ error: "ProofShift is full for today. Please come back tomorrow." }, { status: 429 });
  }

  try {
    const id = await insertJobRun(user.id, job, (user.name ?? "").trim() || "Candidate", user.email?.trim() || null);
    return Response.json({ id });
  } catch (err) {
    // Two fast clicks: the second finds the run the first one made.
    const again = await getJobRun(user.id, job.id).catch(() => null);
    if (again) return Response.json({ id: again.id });
    console.error("join job failed", err);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
