import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";
import type { FileKind, FileMeta } from "@/lib/files";
import type { DayPlan, FinalReview, FollowUpGrade, Review, Role, Seniority, WorkSignals } from "@/lib/schemas";
import { joinScenario } from "@/lib/task-data";

export type SimulationRow = {
  id: string;
  owner_id: string;
  job_ad: string;
  seniority: Seniority;
  role: Role;
  status: "active" | "completed";
  current_day: number;
  final_review: FinalReview | null;
  created_at: string;
};
export type DayRow = { id: string; simulation_id: string; day_number: number; focus: string; manager_brief: string; created_at: string };
export type TaskRow = {
  id: string;
  simulation_id: string;
  day_id: string;
  position: number;
  title: string;
  scenario: string;
  deliverable: string;
  skills: string[];
  rubric: string[];
  estimated_minutes: number;
  status: "open" | "reviewed";
};
export type SubmissionRow = {
  id: string;
  task_id: string;
  attempt: number;
  content: string;
  review: Review | null;
  score: number | null;
  files: FileMeta[];
  signals: WorkSignals | null;
  followup_started_at: string | null;
  followup_answer: string | null;
  followup_seconds: number | null;
  followup_grade: FollowUpGrade | null;
  followup_note: string | null;
  created_at: string;
};
export type UploadedFile = { name: string; mediaType: string; kind: FileKind; bytes: Uint8Array };
export type MessageRow = { id: string; task_id: string | null; sender: "user" | "manager"; content: string; created_at: string };
export type ProofRow = { id: string; owner_id: string; simulation_id: string; slug: string; verification_code: string; snapshot: unknown; published: boolean; created_at: string };

function check<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data as T;
}

export async function getSimulation(userId: string, id: string) {
  const res = await db().from("simulations").select("*").eq("id", id).eq("owner_id", userId).maybeSingle();
  return check(res, "load simulation") as SimulationRow | null;
}

export async function listSimulations(userId: string) {
  const res = await db()
    .from("simulations")
    .select("id, role, seniority, status, current_day, created_at")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  return check(res, "list simulations") as Pick<SimulationRow, "id" | "role" | "seniority" | "status" | "current_day" | "created_at">[];
}

type ProofSummary = { simulation_id: string; slug: string; published: boolean; created_at: string; averageScore: number | null; rating: string | null };

/** Proof link and headline numbers for each finished week, for the dashboard. */
export async function listProofSummaries(userId: string) {
  // Ask only for the two numbers the cards show, not the whole proof record.
  const lean = await db()
    .from("proofs")
    .select("simulation_id, slug, published, created_at, averageScore:snapshot->averageScore, rating:snapshot->finalReview->>rating")
    .eq("owner_id", userId);
  let rows: ProofSummary[];
  if (!lean.error) {
    rows = (lean.data ?? []) as unknown as ProofSummary[];
  } else {
    // If the data API can't pick fields out of the record, read it whole.
    const full = await db().from("proofs").select("simulation_id, slug, published, created_at, snapshot").eq("owner_id", userId);
    const data = check(full, "list proofs") as { simulation_id: string; slug: string; published: boolean; created_at: string; snapshot: { averageScore?: number; finalReview?: { rating?: string } } | null }[];
    rows = data.map((r) => ({ simulation_id: r.simulation_id, slug: r.slug, published: r.published, created_at: r.created_at, averageScore: r.snapshot?.averageScore ?? null, rating: r.snapshot?.finalReview?.rating ?? null }));
  }
  return new Map(rows.map((r) => [r.simulation_id, r]));
}

export async function getBundle(userId: string, simulationId: string) {
  const sim = await getSimulation(userId, simulationId);
  if (!sim) return null;
  const [days, tasks, submissions, messages, proof] = await Promise.all([
    db().from("days").select("*").eq("simulation_id", sim.id).eq("owner_id", userId).order("day_number"),
    db().from("tasks").select("*").eq("simulation_id", sim.id).eq("owner_id", userId).order("position"),
    db().from("submissions").select("*").eq("simulation_id", sim.id).eq("owner_id", userId).order("attempt"),
    db().from("messages").select("*").eq("simulation_id", sim.id).eq("owner_id", userId).order("created_at"),
    db().from("proofs").select("slug, verification_code, published, created_at").eq("simulation_id", sim.id).eq("owner_id", userId).maybeSingle(),
  ]);
  return {
    sim,
    days: check(days, "load days") as DayRow[],
    tasks: check(tasks, "load tasks") as TaskRow[],
    submissions: check(submissions, "load submissions") as SubmissionRow[],
    messages: check(messages, "load messages") as MessageRow[],
    proof: check(proof, "load proof") as Pick<ProofRow, "slug" | "verification_code" | "published" | "created_at"> | null,
  };
}
export type Bundle = NonNullable<Awaited<ReturnType<typeof getBundle>>>;

export async function countSimulationsSince(userId: string, since: Date) {
  const res = await db()
    .from("simulations")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", userId)
    .gte("created_at", since.toISOString());
  if (res.error) throw new Error(`count simulations: ${res.error.message}`);
  return res.count ?? 0;
}

export async function insertSimulation(userId: string, jobAd: string, seniority: Seniority, role: Role) {
  const res = await db().from("simulations").insert({ owner_id: userId, job_ad: jobAd, seniority, role }).select("id").single();
  return (check(res, "save simulation") as { id: string }).id;
}

export async function insertDay(userId: string, sim: SimulationRow, dayNumber: number, plan: DayPlan) {
  const dayRes = await db()
    .from("days")
    .insert({ owner_id: userId, simulation_id: sim.id, day_number: dayNumber, focus: plan.focus.trim().replace(/[.\s]+$/, ""), manager_brief: plan.managerBrief })
    .select("id")
    .single();
  const day = check(dayRes, "save day") as { id: string };
  const rows = plan.tasks.map((t, i) => ({
    owner_id: userId,
    simulation_id: sim.id,
    day_id: day.id,
    position: dayNumber * 10 + i,
    title: t.title,
    scenario: joinScenario(t.scenario, t.data),
    deliverable: t.deliverable,
    skills: t.skills,
    rubric: t.rubric,
    estimated_minutes: t.estimatedMinutes,
  }));
  check(await db().from("tasks").insert(rows).select("id"), "save tasks");
  check(await db().from("simulations").update({ current_day: dayNumber }).eq("id", sim.id).eq("owner_id", userId).select("id"), "advance day");
  return day.id;
}

export async function getTask(userId: string, taskId: string) {
  const res = await db().from("tasks").select("*").eq("id", taskId).eq("owner_id", userId).maybeSingle();
  return check(res, "load task") as TaskRow | null;
}

export async function listSubmissions(userId: string, taskId: string) {
  const res = await db().from("submissions").select("*").eq("task_id", taskId).eq("owner_id", userId).order("attempt");
  return check(res, "load submissions") as SubmissionRow[];
}

export async function saveSubmission(
  userId: string,
  task: TaskRow,
  attempt: number,
  content: string,
  review: Review,
  uploads: UploadedFile[] = [],
  signals: WorkSignals | null = null,
  carried: Pick<SubmissionRow, "followup_started_at" | "followup_answer" | "followup_seconds" | "followup_grade" | "followup_note"> | null = null,
) {
  const files: (FileMeta & { data: string })[] = uploads.map((f) => {
    const buf = Buffer.from(f.bytes);
    return {
      id: crypto.randomUUID(),
      name: f.name,
      mediaType: f.mediaType,
      size: buf.length,
      sha256: createHash("sha256").update(buf).digest("hex"),
      kind: f.kind,
      data: buf.toString("base64"),
    };
  });
  const meta: FileMeta[] = files.map(({ data: _data, ...m }) => m);
  const res = await db()
    .from("submissions")
    .insert({ owner_id: userId, simulation_id: task.simulation_id, task_id: task.id, attempt, content, review, score: review.score, files: meta, signals, ...(carried ?? {}) })
    .select("*")
    .single();
  const row = check(res, "save submission") as SubmissionRow;
  if (files.length) {
    check(
      await db()
        .from("submission_files")
        .insert(
          files.map((f) => ({
            id: f.id,
            submission_id: row.id,
            owner_id: userId,
            name: f.name,
            media_type: f.mediaType,
            size_bytes: f.size,
            sha256: f.sha256,
            data: f.data,
          })),
        )
        .select("id"),
      "save files",
    );
  }
  check(await db().from("tasks").update({ status: "reviewed" }).eq("id", task.id).eq("owner_id", userId).select("id"), "update task");
  return row;
}

export async function listMessages(userId: string, taskId: string) {
  const res = await db().from("messages").select("*").eq("task_id", taskId).eq("owner_id", userId).order("created_at");
  return check(res, "load messages") as MessageRow[];
}

export async function saveMessage(userId: string, simulationId: string, taskId: string, sender: "user" | "manager", content: string) {
  check(
    await db().from("messages").insert({ owner_id: userId, simulation_id: simulationId, task_id: taskId, sender, content }).select("id"),
    "save message",
  );
}

export async function completeSimulation(userId: string, simulationId: string, finalReview: FinalReview) {
  check(
    await db().from("simulations").update({ status: "completed", final_review: finalReview }).eq("id", simulationId).eq("owner_id", userId).select("id"),
    "complete simulation",
  );
}

export async function insertProof(userId: string, simulationId: string, slug: string, verificationCode: string, snapshot: unknown) {
  check(
    await db().from("proofs").insert({ owner_id: userId, simulation_id: simulationId, slug, verification_code: verificationCode, snapshot }).select("id"),
    "save proof",
  );
}

/** Marks the week closed without touching its review: used to repair a week whose proof already exists. */
export async function closeSimulation(userId: string, simulationId: string) {
  check(await db().from("simulations").update({ status: "completed" }).eq("id", simulationId).eq("owner_id", userId).select("id"), "close simulation");
}

export async function countAllSimulationsSince(since: Date) {
  const res = await db().from("simulations").select("id", { count: "exact", head: true }).gte("created_at", since.toISOString());
  if (res.error) throw new Error(`count all simulations: ${res.error.message}`);
  return res.count ?? 0;
}

/** Any proof by its link, published or not. Callers must check who is asking before showing an unpublished one. */
export async function getProofBySlug(slug: string) {
  const res = await db().from("proofs").select("*").eq("slug", slug).maybeSingle();
  return check(res, "load proof") as ProofRow | null;
}

export async function setProofPublished(userId: string, slug: string, published: boolean) {
  const res = await db().from("proofs").update({ published }).eq("slug", slug).eq("owner_id", userId).select("slug");
  return (check(res, "update proof") as { slug: string }[]).length > 0;
}

export async function getPublishedProof(slug: string) {
  const res = await db().from("proofs").select("*").eq("slug", slug).eq("published", true).maybeSingle();
  return check(res, "load proof") as ProofRow | null;
}

export type StoredFile = { id: string; submission_id: string; owner_id: string; name: string; media_type: string; sha256: string; data: string };

export async function getSubmissionFile(fileId: string) {
  const res = await db().from("submission_files").select("id, submission_id, owner_id, name, media_type, sha256, data").eq("id", fileId).maybeSingle();
  return check(res, "load file") as StoredFile | null;
}

export async function getSubmission(userId: string, submissionId: string) {
  const res = await db().from("submissions").select("*").eq("id", submissionId).eq("owner_id", userId).maybeSingle();
  return check(res, "load submission") as (SubmissionRow & { simulation_id: string }) | null;
}

export async function startFollowUp(userId: string, submissionId: string) {
  const res = await db()
    .from("submissions")
    .update({ followup_started_at: new Date().toISOString() })
    .eq("id", submissionId)
    .eq("owner_id", userId)
    .is("followup_started_at", null)
    .select("followup_started_at");
  return check(res, "start follow-up") as { followup_started_at: string }[];
}

export async function answerFollowUp(userId: string, submissionId: string, answer: string, seconds: number) {
  const res = await db()
    .from("submissions")
    .update({ followup_answer: answer, followup_seconds: seconds })
    .eq("id", submissionId)
    .eq("owner_id", userId)
    .is("followup_answer", null)
    .select("id");
  return check(res, "save follow-up") as { id: string }[];
}

export async function saveFollowUpGrade(userId: string, submissionId: string, grade: FollowUpGrade, note: string) {
  const res = await db()
    .from("submissions")
    .update({ followup_grade: grade, followup_note: note.slice(0, 500) })
    .eq("id", submissionId)
    .eq("owner_id", userId)
    .select("id");
  return check(res, "save follow-up grade") as { id: string }[];
}

/** Tasks whose latest attempt still has an unanswered follow-up question. */
export function pendingFollowUps(tasks: Pick<TaskRow, "id">[], submissions: SubmissionRow[]) {
  return tasks.filter((t) => {
    const last = submissions.filter((s) => s.task_id === t.id).at(-1);
    return !!last?.review?.followUpQuestion && last.followup_answer == null;
  });
}
