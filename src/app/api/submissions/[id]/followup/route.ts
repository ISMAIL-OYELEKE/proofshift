import { z } from "zod";
import { userOr401 } from "@/lib/server/auth";
import { answerFollowUp, getSimulation, getSubmission, getTask, saveFollowUpGrade, startFollowUp } from "@/lib/server/data";
import { gradeFollowUp } from "@/lib/server/followup-grade";
import { FOLLOWUP_MAX_CHARS } from "@/lib/followup";

export const maxDuration = 60;

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("answer"), answer: z.string().max(FOLLOWUP_MAX_CHARS) }),
]);

/**
 * The manager's surprise follow-up question. "start" stamps the time on the
 * server (once); "answer" saves the answer (once) with the seconds taken, as
 * measured by the server, so the time on the proof page can't be edited.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/submissions/[id]/followup">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { id } = await ctx.params;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });

  const sub = await getSubmission(user.id, id);
  if (!sub || !sub.review?.followUpQuestion) return Response.json({ error: "Question not found." }, { status: 404 });
  const sim = await getSimulation(user.id, sub.simulation_id);
  if (!sim || sim.status === "completed") return Response.json({ error: "This week is closed." }, { status: 409 });

  if (parsed.data.action === "start") {
    if (!sub.followup_started_at) await startFollowUp(user.id, id);
    const fresh = await getSubmission(user.id, id);
    return Response.json({ startedAt: fresh?.followup_started_at, question: sub.review.followUpQuestion });
  }

  if (sub.followup_answer != null) return Response.json({ error: "Already answered." }, { status: 409 });
  if (!sub.followup_started_at) return Response.json({ error: "Open the question first." }, { status: 409 });
  const seconds = Math.max(1, Math.round((Date.now() - new Date(sub.followup_started_at).getTime()) / 1000));
  const answer = parsed.data.answer.trim() || "(no answer)";
  await answerFollowUp(user.id, id, answer, seconds);

  // Grade it now, out of the candidate's sight. If the AI is busy the grade
  // stays empty and is done when the week is finished.
  const task = await getTask(user.id, sub.task_id);
  if (task) {
    const result = await gradeFollowUp({
      role: sim.role,
      seniority: sim.seniority,
      taskTitle: task.title,
      deliverable: task.deliverable,
      submission: sub.content,
      fileNames: (sub.files ?? []).map((f) => f.name),
      question: sub.review.followUpQuestion,
      answer,
      seconds,
    });
    if (result) await saveFollowUpGrade(user.id, id, result.grade, result.reason);
  }
  return Response.json({ ok: true, seconds });
}
