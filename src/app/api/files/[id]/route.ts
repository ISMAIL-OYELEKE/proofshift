import { userOr401 } from "@/lib/server/auth";
import { getSubmissionFile } from "@/lib/server/data";
import { fileResponse } from "@/lib/server/file-response";

/** The owner opens a file they handed in. */
export async function GET(_request: Request, ctx: RouteContext<"/api/files/[id]">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  const file = await getSubmissionFile(id);
  if (!file || file.owner_id !== user.id) return new Response("Not found", { status: 404 });
  return fileResponse(file);
}
