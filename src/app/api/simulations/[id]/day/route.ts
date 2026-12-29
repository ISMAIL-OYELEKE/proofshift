import { aiErrorResponse } from "@/lib/server/ai";
import { userOr401 } from "@/lib/server/auth";
import { getBundle, getJobById, insertDay, pendingFollowUps } from "@/lib/server/data";
import { jobDay, writeDay } from "@/lib/server/day-writer";
import { splitScenario } from "@/lib/task-data";

export const maxDuration = 60;

/** Creates the next day of the simulation: day 1 if none exists, else the day after a finished one. */
export async function POST(_request: Request, ctx: RouteContext<"/api/simulations/[id]/day">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { id } = await ctx.params;

  const bundle = await getBundle(user.id, id);
  if (!bundle) return Response.json({ error: "Simulation not found." }, { status: 404 });
  const { sim, days, tasks, submissions } = bundle;
  if (sim.status === "completed") return Response.json({ error: "This week is already complete." }, { status: 409 });
  const totalDays = sim.total_days ?? 5;

  let next = 1;
  if (days.length > 0) {
    const last = days[days.length - 1];
    const open = tasks.filter((t) => t.day_id === last.id && t.status !== "reviewed");
    if (open.length > 0) return Response.json({ error: "Finish today's tasks first." }, { status: 409 });
    if (pendingFollowUps(tasks.filter((t) => t.day_id === last.id), submissions).length > 0) {
      return Response.json({ error: `Answer ${sim.role.manager.name.split(" ")[0]}'s follow-up questions first.` }, { status: 409 });
    }
    if (last.day_number >= totalDays) return Response.json({ error: "Every day is done. Finish to get your review." }, { status: 409 });
    next = last.day_number + 1;
  }

  try {
    // A run of an employer's job gets the job's own tasks, the same for every
    // candidate. A person's own week is written for them, knowing their week so far.
    const job = sim.job_id ? await getJobById(sim.job_id) : null;
    const plan = job
      ? await jobDay(job, next)
      : await writeDay({
          role: sim.role,
          seniority: sim.seniority,
          day: next,
          totalDays,
          earlier: days.map((d) => ({
            day: d.day_number,
            focus: d.focus,
            tasks: tasks
              .filter((t) => t.day_id === d.id)
              .map((t) => ({ title: t.title, skills: t.skills, data: splitScenario(t.scenario).data, score: submissions.filter((s) => s.task_id === t.id).at(-1)?.score ?? null })),
          })),
        });
    await insertDay(user.id, sim, next, plan);
    return Response.json({ day: next });
  } catch (err) {
    console.error("create day failed", err);
    return aiErrorResponse(err, "Your manager is stuck in a meeting. Please try again.");
  }
}
