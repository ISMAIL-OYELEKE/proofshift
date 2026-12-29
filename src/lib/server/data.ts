import "server-only";
import { createHash } from "node:crypto";
import { db } from "@/lib/server/db";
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
  /** Set when this run belongs to an employer's job (hiring mode). */
  job_id: string | null;
  total_days: number;
  candidate_name: string | null;
  candidate_email?: string | null;
};
export type AccountKind = "candidate" | "employer";
export type JobRow = { id: string; owner_id: string; slug: string; job_ad: string; seniority: Seniority; role: Role; total_days: number; status: "open" | "closed"; created_at: string };
export type JobDayRow = { id: string; job_id: string; day_number: number; plan: DayPlan; created_at: string };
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
    .select("id, role, seniority, status, current_day, created_at, job_id, total_days")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  return check(res, "list simulations") as Pick<SimulationRow, "id" | "role" | "seniority" | "status" | "current_day" | "created_at" | "job_id" | "total_days">[];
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
    // A run of an employer's job is limited by that job, not by the candidate's own daily weeks.
    .is("job_id", null)
    .gte("created_at", since.toISOString());
  if (res.error) throw new Error(`count simulations: ${res.error.message}`);
  return res.count ?? 0;
}

export async function insertSimulation(userId: string, jobAd: string, seniority: Seniority, role: Role) {
  const res = await db().from("simulations").insert({ owner_id: userId, job_ad: jobAd, seniority, role }).select("id").single();
  return (check(res, "save simulation") as { id: string }).id;
}

// ---------- Hiring mode ----------

export async function getAccountKind(userId: string): Promise<AccountKind | null> {
  const res = await db().from("profiles").select("kind").eq("user_id", userId).maybeSingle();
  return (check(res, "load profile") as { kind: AccountKind } | null)?.kind ?? null;
}

export async function setAccountKind(userId: string, kind: AccountKind) {
  const existing = await getAccountKind(userId);
  const res = existing
    ? await db().from("profiles").update({ kind }).eq("user_id", userId).select("user_id")
    : await db().from("profiles").insert({ user_id: userId, kind }).select("user_id");
  check(res, "save profile");
}

export async function insertJob(userId: string, slug: string, jobAd: string, seniority: Seniority, role: Role, totalDays: number) {
  const res = await db().from("jobs").insert({ owner_id: userId, slug, job_ad: jobAd, seniority, role, total_days: totalDays }).select("id").single();
  return (check(res, "save job") as { id: string }).id;
}

export async function listJobs(userId: string) {
  const res = await db().from("jobs").select("id, slug, role, seniority, total_days, status, created_at").eq("owner_id", userId).order("created_at", { ascending: false });
  return check(res, "list jobs") as Pick<JobRow, "id" | "slug" | "role" | "seniority" | "total_days" | "status" | "created_at">[];
}

/** A job, for the employer who owns it. */
export async function getJob(userId: string, id: string) {
  const res = await db().from("jobs").select("*").eq("id", id).eq("owner_id", userId).maybeSingle();
  return check(res, "load job") as JobRow | null;
}

/** A job by its share link, for anyone. Callers decide what a visitor may see. */
export async function getJobBySlug(slug: string) {
  const res = await db().from("jobs").select("*").eq("slug", slug).maybeSingle();
  return check(res, "load job") as JobRow | null;
}

export async function getJobById(id: string) {
  const res = await db().from("jobs").select("*").eq("id", id).maybeSingle();
  return check(res, "load job") as JobRow | null;
}

export async function setJobStatus(userId: string, id: string, status: JobRow["status"]) {
  const res = await db().from("jobs").update({ status }).eq("id", id).eq("owner_id", userId).select("id");
  return (check(res, "update job") as { id: string }[]).length > 0;
}

export async function countJobsSince(userId: string, since: Date) {
  const res = await db().from("jobs").select("id", { count: "exact", head: true }).eq("owner_id", userId).gte("created_at", since.toISOString());
  if (res.error) throw new Error(`count jobs: ${res.error.message}`);
  return res.count ?? 0;
}

export async function listJobDays(jobId: string) {
  const res = await db().from("job_days").select("*").eq("job_id", jobId).order("day_number");
  return check(res, "load job days") as JobDayRow[];
}

/**
 * Saves a job's tasks for one day and returns the copy that counts. If two
 * people reach the same day at the same moment, the first one saved wins and
 * both get that one, so every candidate still works the same tasks.
 */
export async function saveJobDay(jobId: string, dayNumber: number, plan: DayPlan): Promise<DayPlan> {
  const res = await db().from("job_days").insert({ job_id: jobId, day_number: dayNumber, plan }).select("id");
  if (!res.error) return plan;
  const saved = (await listJobDays(jobId)).find((d) => d.day_number === dayNumber);
  if (saved) return saved.plan;
  throw new Error(`save job day: ${res.error.message}`);
}

/** The signed-in candidate's own run of a job, if they started one. */
export async function getJobRun(userId: string, jobId: string) {
  const res = await db().from("simulations").select("id, status, current_day").eq("job_id", jobId).eq("owner_id", userId).maybeSingle();
  return check(res, "load job run") as Pick<SimulationRow, "id" | "status" | "current_day"> | null;
}

export async function countJobRuns(jobId: string) {
  const res = await db().from("simulations").select("id", { count: "exact", head: true }).eq("job_id", jobId);
  if (res.error) throw new Error(`count job runs: ${res.error.message}`);
  return res.count ?? 0;
}

export async function insertJobRun(userId: string, job: JobRow, candidateName: string, candidateEmail: string | null) {
  const res = await db()
    .from("simulations")
    .insert({ owner_id: userId, job_ad: job.job_ad, seniority: job.seniority, role: job.role, job_id: job.id, total_days: job.total_days, candidate_name: candidateName, candidate_email: candidateEmail })
    .select("id")
    .single();
  return (check(res, "save job run") as { id: string }).id;
}

export type CandidateRun = {
  id: string;
  ownerId: string;
  name: string;
  /** The address the candidate signed up with. Only ever shown to the job's employer. */
  email: string | null;
  status: SimulationRow["status"];
  currentDay: number;
  startedAt: string;
  /** Tasks reviewed so far, and the average of their counted scores. */
  tasksDone: number;
  runningScore: number | null;
  proof: { slug: string; averageScore: number | null; rating: string | null; explained: { passed: number; total: number } | null; finishedAt: string } | null;
};

/** Everyone who started a job, with what the employer's list needs. Callers must check the job belongs to the asker. */
export async function listJobRuns(jobId: string): Promise<CandidateRun[]> {
  const simsRes = await db().from("simulations").select("id, owner_id, status, current_day, created_at, candidate_name, candidate_email").eq("job_id", jobId).order("created_at");
  const sims = check(simsRes, "list job runs") as (Pick<SimulationRow, "id" | "owner_id" | "status" | "current_day" | "created_at" | "candidate_name" | "candidate_email">)[];
  if (sims.length === 0) return [];
  const ids = sims.map((s) => s.id);
  const [subsRes, proofsRes] = await Promise.all([
    db().from("submissions").select("simulation_id, task_id, attempt, score").in("simulation_id", ids),
    db().from("proofs").select("simulation_id, slug, snapshot, created_at").in("simulation_id", ids),
  ]);
  const subs = check(subsRes, "load job submissions") as { simulation_id: string; task_id: string; attempt: number; score: number | null }[];
  const proofs = check(proofsRes, "load job proofs") as { simulation_id: string; slug: string; created_at: string; snapshot: { candidateName?: string; averageScore?: number; explained?: { passed: number; total: number }; finalReview?: { rating?: string } } | null }[];
  return sims.map((s) => {
    // The better attempt of each task counts, as on the proof page.
    const best = new Map<string, number>();
    for (const x of subs) if (x.simulation_id === s.id && x.score != null) best.set(x.task_id, Math.max(best.get(x.task_id) ?? 0, x.score));
    const scores = [...best.values()];
    const p = proofs.find((x) => x.simulation_id === s.id);
    return {
      id: s.id,
      ownerId: s.owner_id,
      name: p?.snapshot?.candidateName ?? s.candidate_name ?? "Candidate",
      email: s.candidate_email ?? null,
      status: s.status,
      currentDay: s.current_day,
      startedAt: s.created_at,
      tasksDone: scores.length,
      runningScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      proof: p
        ? { slug: p.slug, averageScore: p.snapshot?.averageScore ?? null, rating: p.snapshot?.finalReview?.rating ?? null, explained: p.snapshot?.explained ? { passed: p.snapshot.explained.passed, total: p.snapshot.explained.total } : null, finishedAt: p.created_at }
        : null,
    };
  });
}

/** How many candidates each of an employer's jobs has, started and finished. */
export async function countRunsByJob(jobIds: string[]) {
  const counts = new Map<string, { started: number; finished: number }>();
  if (jobIds.length === 0) return counts;
  const res = await db().from("simulations").select("job_id, status").in("job_id", jobIds);
  for (const r of check(res, "count job runs") as { job_id: string; status: SimulationRow["status"] }[]) {
    const c = counts.get(r.job_id) ?? { started: 0, finished: 0 };
    c.started++;
    if (r.status === "completed") c.finished++;
    counts.set(r.job_id, c);
  }
  return counts;
}

/** True when the file belongs to work done for a job the asker owns. */
export async function ownsJobOfSubmission(userId: string, submissionId: string) {
  const res = await db().from("submissions").select("simulation_id").eq("id", submissionId).maybeSingle();
  const simId = (check(res, "load submission simulation") as { simulation_id: string } | null)?.simulation_id;
  return simId ? ownsJobOfSimulation(userId, simId) : false;
}

/** True when this simulation is a run of a job the asker owns: an employer may open their candidates' proofs. */
export async function ownsJobOfSimulation(userId: string, simulationId: string) {
  const res = await db().from("simulations").select("job_id").eq("id", simulationId).maybeSingle();
  const jobId = (check(res, "load simulation job") as { job_id: string | null } | null)?.job_id;
  if (!jobId) return false;
  return !!(await getJob(userId, jobId));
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
