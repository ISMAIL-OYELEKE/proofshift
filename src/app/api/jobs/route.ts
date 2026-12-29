import { z } from "zod";
import { aiErrorResponse } from "@/lib/server/ai";
import { userOr401 } from "@/lib/server/auth";
import { countJobsSince, insertJob, setAccountKind } from "@/lib/server/data";
import { LIMITS } from "@/lib/server/limits";
import { newSlug } from "@/lib/server/proof";
import { AdBody, adLongEnough, writeRole } from "@/lib/server/role-writer";
import { shortWeekPlan } from "@/lib/schemas";

export const maxDuration = 60;

const Body = AdBody.extend({ totalDays: z.union([z.literal(2), z.literal(5)]).default(5) }).refine(adLongEnough, {
  message: "Paste the full job ad (at least a few sentences), or describe the role you are hiring for.",
});

/** An employer turns a job ad into a job: the workplace and the plan of tasks every candidate will get. */
export async function POST(request: Request) {
  const user = await userOr401();
  if (user instanceof Response) return user;

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const { mode, jobAd, seniority, totalDays } = parsed.data;

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if ((await countJobsSince(user.id, since)) >= LIMITS.jobsPerDay) {
    return Response.json({ error: `You can set up ${LIMITS.jobsPerDay} jobs a day. Come back tomorrow.` }, { status: 429 });
  }

  try {
    const role = await writeRole(mode, jobAd, seniority);
    // The short version keeps the first day and one day of core work.
    if (totalDays === 2 && role.weekPlan) role.weekPlan = shortWeekPlan(role.weekPlan);
    const id = await insertJob(user.id, newSlug(role.jobTitle), jobAd, seniority, role, totalDays);
    // Whoever sets up a job lands on the hiring pages from now on.
    await setAccountKind(user.id, "employer").catch((err) => console.error("save profile failed", err));
    return Response.json({ id, totalDays });
  } catch (err) {
    console.error("create job failed", err);
    return aiErrorResponse(err, "We couldn't read that job ad. Please try again in a moment.");
  }
}
