import "server-only";
import { generateText, Output } from "ai";
import { TEST_MODE, model } from "./ai";
import { listJobDays, saveJobDay, type JobRow } from "./data";
import { dayFocus, dayPlanInstructions, materialInstructions, materialNeeds } from "./prompts";
import { ACTIVITY_MEANING, DayPlanSchema, MaterialSchema, cleanMaterial, cutSelfCritique, givesAnswerAway, isFillTitle, matchToPlan, recentDates, reusedMaterial, stripRepeated, thinMaterial, tidyDayPlan, type DayPlan, type Role, type Seniority } from "@/lib/schemas";
import { dropRepeats } from "@/lib/task-data";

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
5. Its data does not contain the answer: no finished deliverable, proposed solution or model answer. Work to be reviewed or checked never points out its own faults.
6. Its data adds facts that are not in the scenario: real names, order or ticket numbers, dates, times, amounts, the full message or record. Never copy the scenario's sentences into the data, and never call people "Customer A" or "Customer B": give them names and details. For work on customer, order or ticket cases, the data is a table or log of those cases with 5 or more rows.
7. Its data is not a table, draft or code that an earlier task this week, or another task today, already showed, with or without small changes.`;
const indent = (text: string) => text.split("\n").map((l) => `      ${l}`).join("\n");

/** A day that already happened, as the model needs to see it. A score is given only for one person's own week. */
export type EarlierDay = { day: number; focus: string; tasks: { title: string; skills: string[]; data: string; score?: number | null }[] };

/** Writes the tasks for one day: the planned tasks in full, with any thin material written again. */
export async function writeDay({ role, seniority, day: next, totalDays, earlier }: { role: Role; seniority: Seniority; day: number; totalDays: number; earlier: EarlierDay[] }): Promise<DayPlan> {
  const history = earlier
    .map((d) => {
      const lines = d.tasks.map((t) => `  - ${t.title} [${t.skills.join(", ")}]${t.score !== undefined ? ` score ${t.score ?? "n/a"}` : ""}${t.data ? `\n    Material given for this task:\n${indent(t.data.slice(0, MAX_HISTORY_DATA_CHARS))}` : ""}`);
      return `Day ${d.day} (${d.focus}):\n${lines.join("\n")}`;
    })
    .join("\n");
  const earlierTitles = earlier.flatMap((d) => d.tasks.map((t) => t.title));

  // Weeks made since the week plan existed already know today's tasks, each a
  // different kind of work; the model only writes them out. Older weeks plan
  // day by day.
  const planned = role.weekPlan?.find((d) => d.day === next)?.tasks ?? null;
  const ask = planned
    ? `Write Day ${next} of ${totalDays}.\nToday's purpose: ${dayFocus(next, totalDays)}\n\nToday's tasks are already decided. Write exactly these ${planned.length} tasks, in this order, with these skills, and no others. Each task's title, scenario, data, deliverable and rubric must all describe the same piece of work. Keep each title, except one marked "(you choose the title)", which you name after the concrete work you write:\n${planned.map((t, i) => `${i + 1}. ${isFillTitle(t.title) ? `${t.title} (you choose the title)` : t.title} [${t.skills.join(", ")}]: ${t.brief} Activity: ${t.kind}${t.kind in ACTIVITY_MEANING ? ` (${ACTIVITY_MEANING[t.kind as keyof typeof ACTIVITY_MEANING]})` : ""}.${materialNeeds(t.kind) ? ` Its data must hold: ${materialNeeds(t.kind)}.` : ""}`).join("\n")}`
    : `Plan Day ${next} of ${totalDays}.\nToday's purpose: ${dayFocus(next, totalDays)}\n${next === 1 ? "Give 2 tasks." : "Give 2 or 3 tasks."}\n\nKinds of work already done this week, which today's tasks must not repeat: ${earlierTitles.join("; ") || "none yet"}.\n\nFavour skills that have had less practice so far.`;
  const prompt = `${ask}\n\nEarlier this week:\n${history || "Nothing yet: this is the first morning."}\n\n${MATERIAL_CHECK}`;
  const generate = async () => {
    const { output } = await generateText({
      model,
      instructions: dayPlanInstructions(role, seniority),
      prompt,
      output: Output.object({ schema: DayPlanSchema }),
      maxOutputTokens: 3000,
    });
    const tidy = tidyDayPlan(output);
    if (!planned) return { ...tidy, tasks: dropRepeats(tidy.tasks, earlierTitles) };
    // The plan has the last word on which tasks exist and what they are called.
    return { ...tidy, tasks: matchToPlan(tidy.tasks, planned.map((p) => p.title)).map((t, i) => ({ ...t, title: isFillTitle(planned[i].title) && !isFillTitle(t.title) && t.title.trim() ? t.title : planned[i].title, skills: planned[i].skills.length ? planned[i].skills : t.skills })) };
  };
  const usedMaterial = earlier.flatMap((d) => d.tasks.map((t) => t.data)).filter(Boolean);
  const isThin = (plan: DayPlan, i: number) => {
    const others = plan.tasks.filter((_, j) => j < i).map((t) => t.data);
    return thinMaterial(plan.tasks[i].data, plan.tasks[i].scenario, planned?.[i]?.kind, [...usedMaterial, ...others]);
  };
  /** Writes one task's material again, on its own. Null when the result is no fuller than the first. */
  const rewrite = async (plan: DayPlan, i: number, budgetMs: number) => {
    const task = plan.tasks[i];
    const kind = planned?.[i]?.kind;
    const first = task.data.trim();
    const others = plan.tasks.filter((_, j) => j !== i).map((t) => t.data);
    const wasReused = reusedMaterial(first, [...usedMaterial, ...others]);
    const wasGivenAway = givesAnswerAway(first, kind);
    const { output } = await generateText({
      model,
      instructions: materialInstructions(role, seniority),
      prompt: `TASK: ${task.title} (Day ${next} of ${totalDays})${kind ? `\nKind of work: ${kind}${kind in ACTIVITY_MEANING ? `, ${ACTIVITY_MEANING[kind as keyof typeof ACTIVITY_MEANING]}` : ""}` : ""}
Task text the person reads: ${task.scenario}
What they hand in: ${task.deliverable}
A strong answer: ${task.rubric.join("; ")}
The material must hold: ${(kind && materialNeeds(kind)) || "everything the task text refers to, written out in full, with names, dates and figures"}.

${wasReused ? "First draft of the material, which cannot be used because an earlier task this week already showed it. Write completely different material: other records, other names, other figures, another draft" : wasGivenAway ? "First draft of the material, which cannot be used because it points out its own faults. Write it again as the colleague would hand it in, sure that it is right, with the faults left in and never mentioned" : `First draft of the material, which was too thin (${first.length} characters)`}:
${first || "(none)"}

Already used this week (do not reuse):
${usedMaterial.map((d) => d.slice(0, 400)).join("\n---\n") || "nothing yet"}`,
      output: Output.object({ schema: MaterialSchema }),
      maxOutputTokens: 1800,
      abortSignal: AbortSignal.timeout(budgetMs),
    });
    const data = recentDates([cleanMaterial(output.data)])[0];
    // Material that was thrown out for being a repeat, or for pointing out its
    // own faults, is replaced by anything fresh; otherwise it must be fuller.
    const better = !reusedMaterial(data, [...usedMaterial, ...others]) && !givesAnswerAway(data, kind) && data.length >= (wasReused || wasGivenAway ? 120 : Math.max(first.length * 1.3, 120));
    console.log(`material rewrite: day ${next} "${task.title}" (${kind ?? "no kind"}) ${first.length} -> ${data.length} characters, ${better ? "kept" : "dropped"}`);
    return better ? { ...task, scenario: stripRepeated(task.scenario, data), data } : null;
  };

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
  // Last resort for work to be reviewed that still lists its own faults.
  plan.tasks = plan.tasks.map((t, i) => ({ ...t, data: cutSelfCritique(t.data, planned?.[i]?.kind) }));
  return plan;
}

/**
 * The tasks for one day of an employer's job. They are written the first time
 * anyone needs them (the employer's set-up, or the first candidate to get
 * there) and every later candidate gets the same copy.
 */
export async function jobDay(job: JobRow, day: number): Promise<DayPlan> {
  const saved = await listJobDays(job.id);
  const have = saved.find((d) => d.day_number === day);
  if (have) return have.plan;
  const earlier: EarlierDay[] = saved
    .filter((d) => d.day_number < day)
    .map((d) => ({ day: d.day_number, focus: d.plan.focus, tasks: d.plan.tasks.map((t) => ({ title: t.title, skills: t.skills, data: t.data })) }));
  const plan = await writeDay({ role: job.role, seniority: job.seniority, day, totalDays: job.total_days, earlier });
  return saveJobDay(job.id, day, plan);
}
