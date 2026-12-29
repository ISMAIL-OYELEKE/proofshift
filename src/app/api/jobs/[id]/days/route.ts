import { aiErrorResponse } from "@/lib/server/ai";
import { userOr401 } from "@/lib/server/auth";
import { getJob, listJobDays } from "@/lib/server/data";
import { jobDay } from "@/lib/server/day-writer";

export const maxDuration = 60;

/**
 * Writes the next day of a job's tasks that is not written yet. The employer's
 * page calls this once per day right after setting the job up, so candidates
 * never wait and the employer can read the tasks before sharing the link.
 */
export async function POST(_request: Request, ctx: RouteContext<"/api/jobs/[id]/days">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  const job = await getJob(user.id, id);
  if (!job) return Response.json({ error: "Job not found." }, { status: 404 });

  const written = new Set((await listJobDays(job.id)).map((d) => d.day_number));
  const next = Array.from({ length: job.total_days }, (_, i) => i + 1).find((n) => !written.has(n));
  if (!next) return Response.json({ written: job.total_days, total: job.total_days, done: true });
  try {
    await jobDay(job, next);
    return Response.json({ written: written.size + 1, total: job.total_days, done: written.size + 1 >= job.total_days });
  } catch (err) {
    console.error("write job day failed", err);
    return aiErrorResponse(err, "We couldn't write that day's tasks. Please try again.");
  }
}
