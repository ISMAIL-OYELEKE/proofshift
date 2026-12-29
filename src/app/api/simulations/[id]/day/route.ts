import { generateText, Output } from "ai";
import { aiErrorResponse, model } from "@/lib/server/ai";
import { userOr401 } from "@/lib/server/auth";
import { getBundle, insertDay, pendingFollowUps } from "@/lib/server/data";
import { DAY_FOCUS, dayPlanInstructions } from "@/lib/server/prompts";
import { DayPlanSchema, tidyDayPlan } from "@/lib/schemas";
import { dropRepeats, splitScenario } from "@/lib/task-data";

export const maxDuration = 60;

// Earlier tasks' material goes back to the model, so a later day that builds on
// it ("the feedback from Day 3") restates the same facts instead of new ones.
const MAX_HISTORY_DATA_CHARS = 1200;
const indent = (text: string) => text.split("\n").map((l) => `      ${l}`).join("\n");

/** Creates the next day of the simulation: day 1 if none exists, else the day after a finished one. */
export async function POST(_request: Request, ctx: RouteContext<"/api/simulations/[id]/day">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { id } = await ctx.params;

  const bundle = await getBundle(user.id, id);
  if (!bundle) return Response.json({ error: "Simulation not found." }, { status: 404 });
  const { sim, days, tasks, submissions } = bundle;
  if (sim.status === "completed") return Response.json({ error: "This week is already complete." }, { status: 409 });

  let next = 1;
  if (days.length > 0) {
    const last = days[days.length - 1];
    const open = tasks.filter((t) => t.day_id === last.id && t.status !== "reviewed");
    if (open.length > 0) return Response.json({ error: "Finish today's tasks first." }, { status: 409 });
    if (pendingFollowUps(tasks.filter((t) => t.day_id === last.id), submissions).length > 0) {
      return Response.json({ error: `Answer ${sim.role.manager.name.split(" ")[0]}'s follow-up questions first.` }, { status: 409 });
    }
    if (last.day_number >= 5) return Response.json({ error: "All five days are done. Finish the week." }, { status: 409 });
    next = last.day_number + 1;
  }

  const history = days
    .map((d) => {
      const dayTasks = tasks.filter((t) => t.day_id === d.id);
      const lines = dayTasks.map((t) => {
        const best = submissions.filter((s) => s.task_id === t.id).at(-1);
        const { data } = splitScenario(t.scenario);
        return `  - ${t.title} [${t.skills.join(", ")}] score ${best?.score ?? "n/a"}${data ? `\n    Material given for this task:\n${indent(data.slice(0, MAX_HISTORY_DATA_CHARS))}` : ""}`;
      });
      return `Day ${d.day_number} (${d.focus}):\n${lines.join("\n")}`;
    })
    .join("\n");

  try {
    const { output: plan } = await generateText({
      model,
      instructions: dayPlanInstructions(sim.role, sim.seniority),
      prompt: `Plan Day ${next} of 5.\nToday's purpose: ${DAY_FOCUS[next]}\n${next === 1 ? "Give 2 tasks." : "Give 2 or 3 tasks."}\n\nEarlier this week:\n${history || "Nothing yet: this is the first morning."}\n\nKinds of work already done this week, which today's tasks must not repeat: ${tasks.map((t) => t.title).join("; ") || "none yet"}.\n\nFavour skills that have had less practice so far.`,
      output: Output.object({ schema: DayPlanSchema }),
      maxOutputTokens: 3000,
    });
    const tidy = tidyDayPlan(plan);
    await insertDay(user.id, sim, next, { ...tidy, tasks: dropRepeats(tidy.tasks, tasks.map((t) => t.title)) });
    return Response.json({ day: next });
  } catch (err) {
    console.error("create day failed", err);
    return aiErrorResponse(err, "Your manager is stuck in a meeting. Please try again.");
  }
}
