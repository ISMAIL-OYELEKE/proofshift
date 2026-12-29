import { aiErrorResponse } from "@/lib/server/ai";
import { userOr401 } from "@/lib/server/auth";
import { countAllSimulationsSince, countSimulationsSince, insertSimulation } from "@/lib/server/data";
import { LIMITS } from "@/lib/server/limits";
import { AdBody, adLongEnough, writeRole } from "@/lib/server/role-writer";

export const maxDuration = 60;

const Body = AdBody.refine(adLongEnough, { message: "Paste the full job ad (at least a few sentences), or describe the role you want." });

export async function POST(request: Request) {
  const user = await userOr401();
  if (user instanceof Response) return user;

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if ((await countSimulationsSince(user.id, since)) >= LIMITS.simulationsPerDay) {
    return Response.json({ error: `You can start ${LIMITS.simulationsPerDay} simulations a day. Come back tomorrow.` }, { status: 429 });
  }

  if ((await countAllSimulationsSince(since)) >= LIMITS.simulationsPerDayEveryone) {
    return Response.json({ error: "ProofShift is full for today: lots of people are starting weeks. Please come back tomorrow." }, { status: 429 });
  }

  try {
    const role = await writeRole(parsed.data.mode, parsed.data.jobAd, parsed.data.seniority);
    const id = await insertSimulation(user.id, parsed.data.jobAd, parsed.data.seniority, role);
    return Response.json({ id });
  } catch (err) {
    console.error("create simulation failed", err);
    return aiErrorResponse(err, "We couldn't read that job ad. Please try again in a moment.");
  }
}
