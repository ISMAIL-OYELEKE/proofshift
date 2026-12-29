import { z } from "zod";
import { userOr401 } from "@/lib/server/auth";
import { setAccountKind } from "@/lib/server/data";

const Body = z.object({ kind: z.enum(["candidate", "employer"]) });

/** Saves whether this account is here to practise or to hire. It only decides which pages the account lands on. */
export async function POST(request: Request) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Choose candidate or employer." }, { status: 400 });
  await setAccountKind(user.id, parsed.data.kind);
  return Response.json({ kind: parsed.data.kind });
}
