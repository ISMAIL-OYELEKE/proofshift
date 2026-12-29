import { generateText, Output } from "ai";
import { aiErrorResponse, model } from "@/lib/server/ai";
import { userOr401 } from "@/lib/server/auth";
import { getBundle, insertDay, pendingFollowUps } from "@/lib/server/data";
import { DAY_FOCUS, dayPlanInstructions } from "@/lib/server/prompts";
import { ACTIVITY_MEANING, DayPlanSchema, isFillTitle, thinMaterial, tidyDayPlan, type DayPlan } from "@/lib/schemas";
import { dropRepeats, splitScenario } from "@/lib/task-data";

export const maxDuration = 60;

// Earlier tasks' material goes back to the model, so a later day that builds on
// it ("the feedback from Day 3") restates the same facts instead of new ones.
const MAX_HISTORY_DATA_CHARS = 1200;
// The request may run for 60 seconds; a second attempt only starts if the first was quick.
const RETRY_WINDOW_MS = 22_000;
const MATERIAL_CHECK = `Before you answer, check every task against this list:
1. Its data holds the real, complete material: the code, table, message, log or notes the task talks about, written out in full. Never "No data required", never a placeholder in brackets, never a web link in place of the thing itself, never "review the pull request" or "review the codebase" without the actual code or text to review.
2. If the task says something is wrong or slow, the fault is really there in the material and can be found.
3. It can be done alone from the material: no installing software, no repository to clone, no company system, no teammate to talk to or "collaborate with".
4. Tables use real line breaks, one row per line.
5. Its data adds facts that are not in the scenario: real names, order or ticket numbers, dates, times, amounts, the full message or record. Never copy the scenario's sentences into the data, and never call people "Customer A" or "Customer B": give them names and details. For work on customer, order or ticket cases, the data is a table or log of those cases with 5 or more rows.`;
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

  // Weeks made since the week plan existed already know today's tasks, each a
  // different kind of work; the model only writes them out. Older weeks plan
  // day by day.
  const planned = sim.role.weekPlan?.find((d) => d.day === next)?.tasks ?? null;
  const ask = planned
    ? `Write Day ${next} of 5.\nToday's purpose: ${DAY_FOCUS[next]}\n\nToday's tasks are already decided. Write exactly these ${planned.length} tasks, in this order, with these skills, and no others. Keep each title, except one marked "(you choose the title)", which you name after the concrete work you write:\n${planned.map((t, i) => `${i + 1}. ${isFillTitle(t.title) ? `${t.title} (you choose the title)` : t.title} [${t.skills.join(", ")}]: ${t.brief} Activity: ${t.kind}${t.kind in ACTIVITY_MEANING ? ` (${ACTIVITY_MEANING[t.kind as keyof typeof ACTIVITY_MEANING]})` : ""}.`).join("\n")}`
    : `Plan Day ${next} of 5.\nToday's purpose: ${DAY_FOCUS[next]}\n${next === 1 ? "Give 2 tasks." : "Give 2 or 3 tasks."}\n\nKinds of work already done this week, which today's tasks must not repeat: ${tasks.map((t) => t.title).join("; ") || "none yet"}.\n\nFavour skills that have had less practice so far.`;
  const prompt = `${ask}\n\nEarlier this week:\n${history || "Nothing yet: this is the first morning."}\n\n${MATERIAL_CHECK}`;
  const generate = async (extra = "") => {
    const { output } = await generateText({
      model,
      instructions: dayPlanInstructions(sim.role, sim.seniority),
      prompt: prompt + extra,
      output: Output.object({ schema: DayPlanSchema }),
      maxOutputTokens: 3000,
    });
    const tidy = tidyDayPlan(output);
    if (!planned) return { ...tidy, tasks: dropRepeats(tidy.tasks, tasks.map((t) => t.title)) };
    // The plan has the last word on which tasks exist and what they are called.
    return { ...tidy, tasks: tidy.tasks.slice(0, planned.length).map((t, i) => ({ ...t, title: isFillTitle(planned[i].title) && !isFillTitle(t.title) && t.title.trim() ? t.title : planned[i].title, skills: planned[i].skills.length ? planned[i].skills : t.skills })) };
  };
  const thin = (plan: DayPlan) => plan.tasks.filter((t) => thinMaterial(t.data, t.scenario));

  try {
    const started = Date.now();
    let plan = await generate();
    // A task with nothing to work from is useless. If there is time left in
    // this request, ask once more, naming the tasks that came back empty.
    if (thin(plan).length > 0 && Date.now() - started < RETRY_WINDOW_MS) {
      const again = await generate(`\n\nYour last attempt left these tasks without real material, or with material that only repeats the scenario: ${thin(plan).map((t) => t.title).join("; ")}. Write full material with new facts (names, numbers, dates, the actual records or text) for every task this time.`).catch(() => null);
      if (again && thin(again).length < thin(plan).length) plan = again;
    }
    await insertDay(user.id, sim, next, plan);
    return Response.json({ day: next });
  } catch (err) {
    console.error("create day failed", err);
    return aiErrorResponse(err, "Your manager is stuck in a meeting. Please try again.");
  }
}
