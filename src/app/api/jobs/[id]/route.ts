import { z } from "zod";
import { userOr401 } from "@/lib/server/auth";
import { setJobStatus } from "@/lib/server/data";

const Body = z.object({ status: z.enum(["open", "closed"]) });

/** The employer opens or closes a job. A closed job takes no new candidates; those already in can finish. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/jobs/[id]">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  if (!(await setJobStatus(user.id, id, parsed.data.status))) return Response.json({ error: "Job not found." }, { status: 404 });
  return Response.json({ status: parsed.data.status });
}
