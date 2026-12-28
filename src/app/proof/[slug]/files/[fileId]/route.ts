import { getPublishedProof, getSubmissionFile } from "@/lib/server/data";
import { fileResponse } from "@/lib/server/file-response";
import type { ProofSnapshot } from "@/lib/schemas";

/** Anyone with the proof link can open the files that proof includes, and only those. */
export async function GET(_request: Request, ctx: RouteContext<"/proof/[slug]/files/[fileId]">) {
  const { slug, fileId } = await ctx.params;
  const proof = await getPublishedProof(slug);
  if (!proof) return new Response("Not found", { status: 404 });
  const snapshot = proof.snapshot as ProofSnapshot;
  const listed = snapshot.days.flatMap((d) => d.tasks.flatMap((t) => t.files ?? [])).find((f) => f.id === fileId);
  if (!listed) return new Response("Not found", { status: 404 });
  const file = await getSubmissionFile(fileId);
  // The proof records each file's hash, so a changed file is never served as the original.
  if (!file || file.owner_id !== proof.owner_id || file.sha256 !== listed.sha256) return new Response("Not found", { status: 404 });
  return fileResponse(file);
}
