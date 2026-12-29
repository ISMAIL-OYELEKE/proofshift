import { z } from "zod";
import { userOr401 } from "@/lib/server/auth";
import { setProofPublished } from "@/lib/server/data";

const Body = z.object({ published: z.boolean() });

/** The owner takes their proof page down, or puts it back up. Nothing is deleted. */
export async function POST(request: Request, ctx: RouteContext<"/api/proofs/[slug]">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { slug } = await ctx.params;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const changed = await setProofPublished(user.id, slug, parsed.data.published);
  if (!changed) return Response.json({ error: "Proof not found." }, { status: 404 });
  return Response.json({ published: parsed.data.published });
}
