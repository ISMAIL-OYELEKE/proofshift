import { userOr401 } from "@/lib/server/auth";
import { getSubmissionFile, ownsJobOfSubmission } from "@/lib/server/data";
import { fileResponse } from "@/lib/server/file-response";

/** The owner opens a file they handed in. So can the employer whose job the work was done for. */
export async function GET(_request: Request, ctx: RouteContext<"/api/files/[id]">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  const file = await getSubmissionFile(id);
  if (!file) return new Response("Not found", { status: 404 });
  if (file.owner_id !== user.id && !(await ownsJobOfSubmission(user.id, file.submission_id).catch(() => false))) return new Response("Not found", { status: 404 });
  return fileResponse(file);
}
