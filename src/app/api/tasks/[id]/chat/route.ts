import { streamText, type ModelMessage } from "ai";
import { z } from "zod";
import { model } from "@/lib/server/ai";
import { userOr401 } from "@/lib/server/auth";
import { getSimulation, getTask, listMessages, saveMessage } from "@/lib/server/data";
import { LIMITS } from "@/lib/server/limits";
import { chatInstructions } from "@/lib/server/prompts";

export const maxDuration = 60;

const Body = z.object({ message: z.string().trim().min(1).max(LIMITS.maxChatChars) });

export async function POST(request: Request, ctx: RouteContext<"/api/tasks/[id]/chat">) {
  const user = await userOr401();
  if (user instanceof Response) return user;
  const { id } = await ctx.params;

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Message is empty or too long." }, { status: 400 });

  const task = await getTask(user.id, id);
  if (!task) return Response.json({ error: "Task not found." }, { status: 404 });
  const sim = await getSimulation(user.id, task.simulation_id);
  if (!sim) return Response.json({ error: "Simulation not found." }, { status: 404 });
  if (sim.status === "completed") return Response.json({ error: "This week is closed." }, { status: 409 });

  const history = await listMessages(user.id, task.id);
  // Count the manager's replies, so a message whose reply failed doesn't use up the allowance.
  // The second check stops someone hammering the route while replies fail.
  const sent = history.filter((m) => m.sender === "user").length;
  const answered = history.filter((m) => m.sender === "manager").length;
  if (answered >= LIMITS.chatMessagesPerTask || sent >= LIMITS.chatMessagesPerTask * 2) {
    return Response.json({ error: "That's a lot of questions for one task. Give it your best shot and submit." }, { status: 429 });
  }

  await saveMessage(user.id, sim.id, task.id, "user", parsed.data.message);

  const messages: ModelMessage[] = [
    ...history.map((m): ModelMessage => ({ role: m.sender === "user" ? "user" : "assistant", content: m.content })),
    { role: "user", content: parsed.data.message },
  ];

  const result = streamText({
    model,
    instructions: chatInstructions(sim.role, sim.seniority, `${task.title}\n${task.scenario}\nDeliverable: ${task.deliverable}`),
    messages,
    maxOutputTokens: 400,
    onFinish: async ({ text }) => {
      if (text.trim()) await saveMessage(user.id, sim.id, task.id, "manager", text.trim());
    },
  });
  return result.toTextStreamResponse();
}
