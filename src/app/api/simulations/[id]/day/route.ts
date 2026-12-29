import { generateText, Output } from "ai";
import { TEST_MODE, aiErrorResponse, model } from "@/lib/server/ai";
import { userOr401 } from "@/lib/server/auth";
import { getBundle, insertDay, pendingFollowUps } from "@/lib/server/data";
import { DAY_FOCUS, dayPlanInstructions, materialInstructions, materialNeeds } from "@/lib/server/prompts";
import { ACTIVITY_MEANING, DayPlanSchema, MaterialSchema, cleanMaterial, isFillTitle, matchToPlan, stripRepeated, thinMaterial, tidyDayPlan, type DayPlan } from "@/lib/schemas";
import { dropRepeats, splitScenario } from "@/lib/task-data";

export const maxDuration = 60;

// Earlier tasks' material goes back to the model, so a later day that builds on
// it ("the feedback from Day 3") restates the same facts instead of new ones.
const MAX_HISTORY_DATA_CHARS = 1200;
// The request may run for 60 seconds. Thin tasks get their material written
// again, each on its own and all at once, in whatever time is left.
const DEADLINE_MS = 54_000;
const MIN_REWRITE_MS = 9_000;
const MATERIAL_CHECK = `Before you answer, check every task against this list:
1. Its data holds the real, complete material: the code, table, message, log or notes the task talks about, written out in full. Never "No data required", never a placeholder in brackets, never a web link in place of the thing itself, never "review the pull request" or "review the codebase" without the actual code or text to review.
2. If the task says something is wrong or slow, the fault is really there in the material and can be found.
3. It can be done alone from the material: no installing software, no repository to clone, no company system, no teammate to talk to or "collaborate with".
4. Tables and code use real line breaks, one row or statement per line.
6. Its data does not contain the answer: no finished deliverable, proposed solution or model answer.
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
    ? `Write Day ${next} of 5.\nToday's purpose: ${DAY_FOCUS[next]}\n\nToday's tasks are already decided. Write exactly these ${planned.length} tasks, in this order, with these skills, and no others. Each task's title, scenario, data, deliverable and rubric must all describe the same piece of work. Keep each title, except one marked "(you choose the title)", which you name after the concrete work you write:\n${planned.map((t, i) => `${i + 1}. ${isFillTitle(t.title) ? `${t.title} (you choose the title)` : t.title} [${t.skills.join(", ")}]: ${t.brief} Activity: ${t.kind}${t.kind in ACTIVITY_MEANING ? ` (${ACTIVITY_MEANING[t.kind as keyof typeof ACTIVITY_MEANING]})` : ""}.${materialNeeds(t.kind) ? ` Its data must hold: ${materialNeeds(t.kind)}.` : ""}`).join("\n")}`
    : `Plan Day ${next} of 5.\nToday's purpose: ${DAY_FOCUS[next]}\n${next === 1 ? "Give 2 tasks." : "Give 2 or 3 tasks."}\n\nKinds of work already done this week, which today's tasks must not repeat: ${tasks.map((t) => t.title).join("; ") || "none yet"}.\n\nFavour skills that have had less practice so far.`;
  const prompt = `${ask}\n\nEarlier this week:\n${history || "Nothing yet: this is the first morning."}\n\n${MATERIAL_CHECK}`;
  const generate = async () => {
    const { output } = await generateText({
      model,
      instructions: dayPlanInstructions(sim.role, sim.seniority),
      prompt,
      output: Output.object({ schema: DayPlanSchema }),
      maxOutputTokens: 3000,
    });
    const tidy = tidyDayPlan(output);
    if (!planned) return { ...tidy, tasks: dropRepeats(tidy.tasks, tasks.map((t) => t.title)) };
    // The plan has the last word on which tasks exist and what they are called.
    return { ...tidy, tasks: matchToPlan(tidy.tasks, planned.map((p) => p.title)).map((t, i) => ({ ...t, title: isFillTitle(planned[i].title) && !isFillTitle(t.title) && t.title.trim() ? t.title : planned[i].title, skills: planned[i].skills.length ? planned[i].skills : t.skills })) };
  };
  const usedMaterial = tasks.map((t) => splitScenario(t.scenario).data).filter(Boolean);
  const isThin = (plan: DayPlan, i: number) => {
    const others = plan.tasks.filter((_, j) => j < i).map((t) => t.data);
    return thinMaterial(plan.tasks[i].data, plan.tasks[i].scenario, planned?.[i]?.kind, [...usedMaterial, ...others]);
  };
  /** Writes one task's material again, on its own. Null when the result is no fuller than the first. */
  const rewrite = async (plan: DayPlan, i: number, budgetMs: number) => {
    const task = plan.tasks[i];
    const kind = planned?.[i]?.kind;
    const first = task.data.trim();
    const { output } = await generateText({
      model,
      instructions: materialInstructions(sim.role, sim.seniority),
      prompt: `TASK: ${task.title} (Day ${next} of 5)${kind ? `\nKind of work: ${kind}${kind in ACTIVITY_MEANING ? `, ${ACTIVITY_MEANING[kind as keyof typeof ACTIVITY_MEANING]}` : ""}` : ""}
Task text the person reads: ${task.scenario}
What they hand in: ${task.deliverable}
A strong answer: ${task.rubric.join("; ")}
The material must hold: ${(kind && materialNeeds(kind)) || "everything the task text refers to, written out in full, with names, dates and figures"}.

First draft of the material, which was too thin (${first.length} characters):
${first || "(none)"}

Already used this week (do not reuse):
${usedMaterial.map((d) => d.slice(0, 400)).join("\n---\n") || "nothing yet"}`,
      output: Output.object({ schema: MaterialSchema }),
      maxOutputTokens: 1800,
      abortSignal: AbortSignal.timeout(budgetMs),
    });
    const data = cleanMaterial(output.data);
    const better = data.length >= Math.max(first.length * 1.3, 120) && !usedMaterial.includes(data);
    console.log(`material rewrite: day ${next} "${task.title}" (${kind ?? "no kind"}) ${first.length} -> ${data.length} characters, ${better ? "kept" : "dropped"}`);
    return better ? { ...task, scenario: stripRepeated(task.scenario, data), data } : null;
  };

  try {
    const started = Date.now();
    const plan = await generate();
    const thinOnes = plan.tasks.map((_, i) => i).filter((i) => isThin(plan, i));
    const budget = DEADLINE_MS - (Date.now() - started);
    console.log(`day ${next}: ${plan.tasks.length} tasks (${planned ? "planned" : "no plan"}), thin: ${thinOnes.map((i) => plan.tasks[i].title).join("; ") || "none"}, ${Math.round((Date.now() - started) / 1000)}s so far`);
    if (thinOnes.length > 0 && budget >= MIN_REWRITE_MS && !TEST_MODE) {
      const results = await Promise.allSettled(thinOnes.map((i) => rewrite(plan, i, budget)));
      results.forEach((r, n) => {
        if (r.status === "fulfilled" && r.value) plan.tasks[thinOnes[n]] = r.value;
        else if (r.status === "rejected") console.error("material rewrite failed", r.reason);
      });
    }
    await insertDay(user.id, sim, next, plan);
    return Response.json({ day: next });
  } catch (err) {
    console.error("create day failed", err);
    return aiErrorResponse(err, "Your manager is stuck in a meeting. Please try again.");
  }
}
