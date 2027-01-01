import { z } from "zod";

export const SENIORITY = ["intern", "graduate", "junior"] as const;
export type Seniority = (typeof SENIORITY)[number];

export const RoleSchema = z.object({
  jobTitle: z.string().describe("Job title exactly as the ad states it"),
  companyName: z
    .string()
    .describe("Company name from the ad. If the ad does not name one, invent a plausible fictional name and set companyIsFictional to true"),
  companyIsFictional: z.boolean(),
  companyDescription: z.string().describe("Two sentences: what the company does and who its customers are"),
  industry: z.string(),
  location: z.string().describe("City and country, or 'Remote'"),
  manager: z.object({
    name: z.string().describe("A realistic first and last name that fits the company's location"),
    title: z.string(),
    style: z.string().describe("One sentence on how this manager communicates and what they care about"),
  }),
  team: z
    .array(z.object({ name: z.string(), role: z.string() }))
    .describe("2 or 3 teammates the new hire will work with"),
  tools: z.array(z.string()).describe("Up to 8 tools and software the ad mentions or the role clearly needs"),
  skills: z
    .array(z.object({ name: z.string(), description: z.string() }))
    .min(1)
    .describe("4 to 6 core skills the ad asks for, short names such as 'SQL reporting' or 'Customer communication'"),
  weekGoal: z.string().describe("One sentence: what the new hire should achieve by the end of the first week"),
});

/**
 * The kinds of work a first week can contain. A week uses each one at most
 * once, which is what stops "review a pull request" from coming back on
 * Day 3 with a different table name.
 */
export const ACTIVITIES = ["introduce", "build", "fix", "review", "test", "analyse", "improve", "plan", "design", "document", "communicate", "prioritise", "summarise"] as const;
export const ACTIVITY_MEANING: Record<(typeof ACTIVITIES)[number], string> = {
  introduce: "a first-day written piece based on notes about the team, product or tools",
  build: "produce a new piece of the job's core output from a brief",
  fix: "find and correct something that is broken in the material",
  review: "give written feedback on a colleague's work that is shown in full",
  test: "check that a piece of work is correct: tests, checks or a QA pass",
  analyse: "work out a finding from a table of data and explain it",
  improve: "make an existing, working piece faster, clearer or cheaper",
  plan: "estimate, schedule or break down a piece of future work",
  design: "propose an approach or choose between options and justify it",
  document: "write a guide, note or instructions someone else will follow",
  communicate: "write to a customer or non-expert about a problem or change",
  prioritise: "decide what to do first when requests clash, and say why",
  summarise: "sum up the week's own work for the manager",
};

/** What each activity's material must contain, and the least it can be (characters, and rows for a table). */
export const ACTIVITY_MATERIAL: Record<(typeof ACTIVITIES)[number], { needs: string; minChars: number; minRows?: number }> = {
  introduce: { needs: "the notes the new hire was given: each teammate's name, role and what they own, plus 4 or more concrete facts about the product, customers and tools", minChars: 300 },
  build: { needs: "the full brief: who it is for, the requirements as a list, constraints, and any figures, names or sample records the work must use", minChars: 350 },
  fix: { needs: "the complete broken piece (the code, table, draft or record set) with one or two real faults planted in it. The scenario says only what goes wrong for the user, never where the fault is or what the right value is", minChars: 350 },
  review: { needs: "the colleague's work in full: a draft of 150 to 300 words, or 20 to 40 lines of code, containing 3 or more real problems of different kinds for the reviewer to find", minChars: 700 },
  test: { needs: "the piece to be checked in full, plus the requirements or expected results it must be checked against", minChars: 400 },
  analyse: { needs: "a CSV table with a header row and 10 to 15 data rows, 4 or more columns including counts or amounts (not only rates), with one clear finding in it", minChars: 300, minRows: 8 },
  improve: { needs: "the existing piece in full, with two or more real, findable weaknesses, and the facts needed to judge an improvement (for a query: the table sizes, indexes and current run time; for a text: the audience and what it must achieve)", minChars: 400 },
  plan: { needs: "the request in full: goal, deadline, the people and hours available, the data or systems involved and two or more constraints that force a trade-off", minChars: 350 },
  design: { needs: "the situation in full: who the audience is, what they must decide, the figures or content available and two or more options or constraints to weigh", minChars: 350 },
  document: { needs: "the raw facts to write up: the steps, settings, names and details as rough notes or records, not already in tidy order", minChars: 350 },
  communicate: { needs: "the full message or situation being answered, with the person's name, dates, amounts and what has already happened", minChars: 300 },
  prioritise: { needs: "4 or more competing requests as a list or table: who asked, what they need, the deadline, the effort and what happens if it is late", minChars: 400 },
  summarise: { needs: "nothing new: the person sums up their own week", minChars: 0 },
};

export const WeekPlanSchema = z
  .array(
    z.object({
      day: z.number().describe("1 to 5"),
      tasks: z
        .array(
          z.object({
            title: z.string().describe("Short task title, 3 to 7 words"),
            kind: z.enum(ACTIVITIES).describe("The activity, from the fixed list. Each activity is used at most once in the whole week."),
            brief: z.string().describe("One sentence: what the person produces and from what material"),
            skills: z.array(z.string()).describe("1 to 3 skill names, taken from the skills list"),
          }),
        )
        .describe("2 tasks on day 1 and day 5, 2 or 3 on the other days"),
    }),
  )
  .describe("The whole first week, planned up front: exactly 5 days");
export type WeekPlan = z.infer<typeof WeekPlanSchema>;

/** What the AI returns when a week is created: the workplace and the plan for all five days. */
export const RoleWithPlanSchema = RoleSchema.extend({ weekPlan: WeekPlanSchema });

/** Weeks created before the plan existed have no weekPlan. */
export type Role = z.infer<typeof RoleSchema> & { weekPlan?: WeekPlan };

export const DayPlanSchema = z.object({
  focus: z.string().describe("A 3 to 6 word theme for the day"),
  managerBrief: z
    .string()
    .describe("The manager's morning message to the new hire, 60 to 140 words, in the manager's voice, mentioning today's tasks"),
  tasks: z
    .array(
      z.object({
        title: z.string(),
        scenario: z
          .string()
          .describe("The situation and everything needed to do the task: context, names, constraints. 80 to 200 words. Put tables and numbers in data, not here."),
        data: z
          .string()
          .describe(
            "Required for every task: the material the person works from. A CSV with a header row of column names and 8 to 15 data rows for numbers, records or analysis; otherwise the full text they need, such as product facts, audience and brand voice for content work, the customer's message for a reply, or the notes and details shared in a meeting or tool tour.",
          ),
        deliverable: z
          .string()
          .describe(
            "Exactly what to hand in, in one or two sentences. If it needs a tool (Canva, Excel, Power BI, Figma, the AWS console...), ask for a screenshot or PDF export and end with a typed fallback, such as 'No Canva? Describe the layout, image and colours in words.'",
          ),
        skills: z.array(z.string()).describe("1 to 3 skill names, taken from the role's skills list"),
        rubric: z.array(z.string()).describe("3 or 4 short criteria for what a strong submission does"),
        estimatedMinutes: z.number().describe("Minutes the task should take, 10 to 90"),
      }),
    )
    .min(1)
    .describe("2 or 3 tasks"),
});
export type DayPlan = z.infer<typeof DayPlanSchema>;

export const ReviewSchema = z.object({
  addressesTask: z
    .boolean()
    .describe("Decide this first. false if the submission answers a different task, is off-topic, empty, or just repeats the brief; true only if it is a real attempt at THIS task's deliverable"),
  score: z.number().describe("Overall score, a whole number from 0 to 100"),
  verdict: z.enum(["exceeds", "meets", "needs_work"]),
  skillScores: z
    .array(z.object({ skill: z.string(), score: z.number().describe("1 to 5"), comment: z.string() }))
    .describe("One entry for each of the task's skills, up to 3"),
  whatWorked: z.array(z.string()).describe("Up to 3 real strengths; empty if nothing in the submission works"),
  toImprove: z.array(z.string()).describe("Up to 3 specific improvements; empty if there is nothing important to fix"),
  managerNote: z.string().describe("Two to four sentences from the manager, direct and specific, as a real manager would write"),
  followUpQuestion: z
    .string()
    .describe(
      "Exactly one short question, a single sentence with a single question mark, about a specific choice, number or claim in THEIR submission that only the person who did the work could answer in two or three sentences. Ask why they did something or how a part of their work behaves, starting with words like \"Why did you\" or \"How does your\". Never ask for facts they were not given, never ask them to confirm something a teammate would know, and never ask them to redo or extend the task.",
    ),
});
export type Review = z.infer<typeof ReviewSchema>;

export const FOLLOWUP_GRADES = ["pass", "weak", "fail"] as const;
export type FollowUpGrade = (typeof FOLLOWUP_GRADES)[number];

export const FollowUpGradeSchema = z.object({
  grade: z
    .enum(FOLLOWUP_GRADES)
    .describe(
      "pass: a real answer that fits their submission and explains their own choice. weak: vague, generic, very short, or an honest 'I don't know'. fail: no real answer (greetings, thanks, filler, random letters, off-topic), or it contradicts their own submission",
    ),
  reason: z.string().describe("One short sentence an employer can read, explaining the grade"),
});
export type FollowUpGradeResult = z.infer<typeof FollowUpGradeSchema>;

export const FinalReviewSchema = z.object({
  rating: z.enum(["Outstanding", "Strong", "Solid", "Developing"]),
  summary: z.string().describe("Three to five sentences summarising the week's performance with specific evidence"),
  strengths: z.array(z.string()).describe("2 to 4 strengths"),
  growthAreas: z.array(z.string()).describe("1 to 3 growth areas"),
  skillLevels: z
    .array(z.object({ skill: z.string(), level: z.number().describe("1 to 5"), evidence: z.string() }))
    .describe("One entry per role skill, 3 to 6"),
  reference: z
    .string()
    .describe("A short reference-style paragraph from the manager that an employer could read, honest and specific, 60 to 120 words"),
  nextSteps: z
    .array(z.object({ step: z.string(), resource: z.string().describe("A free resource to learn it, named, such as a well-known free course or documentation site") }))
    .describe("2 to 4 next steps"),
  cvBullets: z
    .array(z.string())
    .describe(
      "3 or 4 bullet points the candidate can paste under this role on their CV, each in the form 'Accomplished X, as measured by Y, by doing Z'. Start with a past-tense verb, no 'I'. Use only work they really handed in this week and real figures from it or from its review (the task score out of 100, counts, amounts in the material). One sentence each, 18 to 32 words.",
    ),
});
/** Proofs issued before the CV entry existed have no cvBullets. */
export type FinalReview = Omit<z.infer<typeof FinalReviewSchema>, "cvBullets"> & { cvBullets?: string[] };

/** The lowest average score that earns a ready-to-copy CV entry. */
export const CV_ENTRY_MIN_SCORE = 70;

/**
 * The CV entry as plain text, ready to paste. It always says the job was a
 * simulation and carries the proof link, so it is honest wherever it ends up.
 */
export function cvEntryText(s: Pick<ProofSnapshot, "role" | "issuedAt" | "averageScore" | "totalDays" | "finalReview">, proofUrl: string) {
  const when = new Date(s.issuedAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const days = s.totalDays ?? 5;
  return [
    `${s.role.jobTitle} (simulated ${days === 5 ? "first week" : `${days}-day work sample`}), ${s.role.companyName}`,
    `ProofShift job simulation, ${when}. Average score ${s.averageScore}/100.`,
    ...(s.finalReview.cvBullets ?? []).map((b) => `- ${b}`),
    `Verified proof of work: ${proofUrl}`,
  ].join("\n");
}

/*
 * The schemas above describe sizes and ranges to the model but do not enforce
 * them: one extra list item used to throw away a whole day or review. These
 * functions tidy the output instead, so a slightly-off answer still works.
 */
const upTo = <T>(list: T[], n: number) => list.slice(0, n);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number.isFinite(n) ? n : lo)));

export function tidyRole(r: Role): Role {
  return { ...r, team: upTo(r.team, 3), tools: upTo(r.tools, 8), skills: upTo(r.skills, 6), weekPlan: r.weekPlan ? tidyWeekPlan(r.weekPlan, upTo(r.skills, 6).map((k) => k.name)) : undefined };
}

const kindKey = (kind: string) => kind.toLowerCase().replace(/[^a-z ]/g, "").replace(/s\b/g, "").trim();

type Activity = (typeof ACTIVITIES)[number];
/** Activities that can stand in for a repeated or missing task, most useful first. Never the first-day intro or the summary. */
const FILL_ORDER: Activity[] = ["review", "analyse", "fix", "design", "plan", "test", "improve", "document", "communicate", "prioritise", "build"];
/** Working titles for stand-in tasks. The manager writes the real title when the day is written. */
export const FILL_TITLES: Record<Activity, string> = {
  introduce: "Introduce the team",
  build: "Produce a new piece of work",
  fix: "Find and fix a fault",
  review: "Review a colleague's work",
  test: "Check a piece of work",
  analyse: "Analyse the figures",
  improve: "Improve an existing piece",
  plan: "Plan a piece of work",
  design: "Choose an approach",
  document: "Write a how-to note",
  communicate: "Explain a change",
  prioritise: "Decide what comes first",
  summarise: "Week summary",
};
export const isFillTitle = (title: string) => Object.values(FILL_TITLES).includes(title);
const MIN_TASKS_PER_DAY = 2;

/**
 * Keeps the plan to five days of two or three tasks, each a different
 * activity. A task whose activity was already used earlier in the week is
 * swapped for an activity the week has not had yet, and a day that is short
 * gets one added, so removing repeats never shortens the week. Returns
 * undefined when the plan is unusable, so the week falls back to planning day
 * by day.
 */
export function tidyWeekPlan(plan: WeekPlan, roleSkills: string[] = []): WeekPlan | undefined {
  const source = [1, 2, 3, 4, 5].map((n) => upTo(plan.find((d) => Math.round(d.day) === n)?.tasks ?? [], 3));
  if (source.some((tasks) => tasks.length === 0)) return undefined;

  const seen = new Set<string>();
  // An activity the plan uses somewhere is left for that task; stand-ins take the ones it never used.
  const planned = new Set(source.flat().map((t) => kindKey(t.kind)));
  const spare = FILL_ORDER.filter((k) => !planned.has(k));
  const skillUse = new Map<string, number>(roleSkills.map((s) => [s, 0]));
  const count = (skills: string[]) => skills.forEach((s) => skillUse.set(s, (skillUse.get(s) ?? 0) + 1));
  const leastUsed = () => [...skillUse].sort((a, b) => a[1] - b[1]).slice(0, 1).map(([s]) => s);
  const standIn = (skills: string[]) => {
    const kind = spare.shift();
    if (!kind) return null;
    seen.add(kind);
    const chosen = skills.length ? skills : leastUsed();
    count(chosen);
    return { title: FILL_TITLES[kind], kind, brief: `New work for today: ${ACTIVITY_MEANING[kind]}.`, skills: chosen };
  };

  return source.map((tasks, i) => {
    const kept: WeekPlan[number]["tasks"] = [];
    for (const t of tasks) {
      const key = kindKey(t.kind);
      const skills = upTo(t.skills, 3);
      if (seen.has(key)) {
        const swap = standIn(skills);
        if (swap) kept.push(swap);
        continue;
      }
      seen.add(key);
      count(skills);
      kept.push({ ...t, skills });
    }
    while (kept.length < MIN_TASKS_PER_DAY) {
      const extra = standIn([]);
      if (!extra) break;
      // On the last day the summary stays last.
      const last = kept.at(-1);
      if (last && kindKey(last.kind) === "summarise") kept.splice(kept.length - 1, 0, extra);
      else kept.push(extra);
    }
    // Every activity is used up and the day would be empty: keep the repeat rather than lose the day.
    if (kept.length === 0) kept.push({ ...tasks[0], skills: upTo(tasks[0].skills, 3) });
    // The introduction opens its day and the summary closes it, wherever the plan put them.
    const rank = (k: string) => (kindKey(k) === "introduce" ? 0 : kindKey(k) === "summarise" ? 2 : 1);
    const ordered = kept.map((t, n) => ({ t, n })).sort((a, b) => rank(a.t.kind) - rank(b.t.kind) || a.n - b.n).map((x) => x.t);
    return { day: i + 1, tasks: ordered };
  });
}

/**
 * The 2-day version of a week, for employers who want a shorter assessment:
 * the first day as planned, then one day of the role's core work (the first
 * task of Day 2 and of Day 3, which are the everyday task and the judgement
 * call). The introduction and the week summary never land on the second day.
 */
export function shortWeekPlan(plan: WeekPlan): WeekPlan {
  const day = (n: number) => plan.find((d) => d.day === n)?.tasks ?? [];
  const core = (t: WeekPlan[number]["tasks"][number]) => !["introduce", "summarise"].includes(kindKey(t.kind));
  const picked = [day(2).find(core), day(3).find(core)].filter((t): t is WeekPlan[number]["tasks"][number] => !!t);
  for (const t of [2, 3, 4, 5].flatMap(day).filter(core)) {
    if (picked.length >= MIN_TASKS_PER_DAY) break;
    if (!picked.includes(t)) picked.push(t);
  }
  return [
    { day: 1, tasks: upTo(day(1), 2) },
    { day: 2, tasks: picked },
  ];
}

/** Tidies task material: real line breaks, and no "CSV data: '...'" wrapper around a table. */
export function cleanMaterial(data: string) {
  let d = data.replace(/(\\r)?\\n/g, "\n").replace(/\\t/g, "\t").trim();
  const wrapped = d.match(/^(?:csv|data|csv data)\s*:\s*['"`]([\s\S]*)['"`]$/i);
  if (wrapped) d = wrapped[1].trim();
  // A closing note that tells the person the piece has faults ("Note: the key
  // findings section has errors") gives the task away, so the line goes.
  d = d.split("\n").filter((l) => !HINT_NOTE.test(l.trim())).join("\n").trim();
  return d;
}
const HINT_NOTE = /^\(?\s*(?:note|hint|nb)\b\s*[:\-][^\n]*\b(?:(?:contains?|has|have|includes?|there (?:is|are))\b[^\n]*\b(?:incorrect|errors?|mistakes?|flaws?|faults?|bugs?|inaccurac\w+|wrong)|intentional\w*|deliberate\w*|planted|(?:the )?(?:data|table|figures?|numbers?|records?|log) (?:shows?|reveals?|indicates?)|notice (?:the|that|how)|look for)\b[^\n]*$/i;

const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec";
const ISO_DATE = /\b(20\d\d)-(\d\d)-(\d\d)\b/g;
const WORD_DATE = new RegExp(`\\b((?:\\d{1,2}(?:st|nd|rd|th)?\\s+)?(?:${MONTHS})\\.?(?:\\s+\\d{1,2}(?:st|nd|rd|th)?)?,?\\s+)(20\\d\\d)\\b`, "g");
/**
 * Moves dates from past years up to now. The model sometimes dates a whole
 * table two or three years back; every date in the texts moves by the same
 * number of years, so the newest one lands within the last twelve months and
 * the gaps between dates stay as they were.
 */
export function recentDates<T extends string[]>(texts: T, today = new Date()): T {
  const found: number[] = [];
  for (const t of texts) {
    for (const m of t.matchAll(ISO_DATE)) found.push(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    for (const m of t.matchAll(WORD_DATE)) found.push(Date.UTC(+m[2], 11, 31));
  }
  if (found.length === 0) return texts;
  const newest = new Date(Math.max(...found));
  let shift = today.getUTCFullYear() - newest.getUTCFullYear();
  if (shift > 0 && Date.UTC(newest.getUTCFullYear() + shift, newest.getUTCMonth(), newest.getUTCDate()) > today.getTime() + 31 * 86_400_000) shift -= 1;
  if (shift <= 0) return texts;
  return texts.map((t) => t.replace(ISO_DATE, (_, y, mo, d) => `${+y + shift}-${mo}-${d}`).replace(WORD_DATE, (_, lead, y) => `${lead}${+y + shift}`)) as T;
}

const words = (text: string) => text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
const RUN = 4;

/**
 * Share of the material that is only the task text again, from 0 to 1,
 * measured in runs of four words. "Customer A reports..." in the brief and
 * the same sentence under the material gives the person nothing to work from.
 */
export function repeatedShare(data: string, scenario: string) {
  const d = words(data);
  if (d.length < RUN) return 0;
  const s = words(scenario);
  const inScenario = new Set<string>();
  for (let i = 0; i + RUN <= s.length; i++) inScenario.add(s.slice(i, i + RUN).join(" "));
  let hits = 0;
  const total = d.length - RUN + 1;
  for (let i = 0; i < total; i++) if (inScenario.has(d.slice(i, i + RUN).join(" "))) hits++;
  return hits / total;
}

const dataRows = (data: string) => Math.max(0, data.trim().split("\n").filter((l) => l.trim()).length - 1);
const sameText = (a: string, b: string) => words(a).join(" ") === words(b).join(" ");

/**
 * True when most of this material was already shown in an earlier task: the
 * same table with a few numbers changed, or the same draft again.
 */
export const reusedMaterial = (data: string, earlier: string[]) => earlier.some((e) => e.trim() && (sameText(e, data) || repeatedShare(data, e) > 0.5));

// Work on these needs records or a piece nobody has seen yet; other tasks may build on earlier material.
const FRESH_KINDS = new Set(["analyse", "review", "test", "fix", "improve", "prioritise"]);
const SELF_CRITIQUE = /\b(?:the|this) (?:draft|analysis|study|write-up|summary) (?:did not|didn't|lacks|lacked|failed to|does not (?:provide|address|discuss|mention|account for|consider))\b|\bareas? for improvement\b|\bthe (?:test|study|analysis) did not (?:account for|consider|address)\b|\b(?:issues?|problems?|errors?|mistakes?|weaknesses) (?:were|was|are|have been) (?:identified|found|noted|spotted)\b|\bupon (?:closer )?review\b/i;
/**
 * True when work the person is asked to check points out its own faults
 * ("however, the draft did not provide a p-value"), which hands them the answer.
 */
const CRITIQUE_HEADING = /^(?:however|but|note|nb|upon (?:closer )?review|on review|issues?|problems?|errors?|mistakes?|weaknesses|known issues|areas? for improvement|in summary|overall)\b[^\n]*\b(?:issues?|problems?|errors?|mistakes?|weaknesses|improvements?|shortcomings)\b[^\n]*$/i;
/**
 * Cuts the part of a piece of work where it starts listing its own faults
 * ("However, upon review, the following issues were identified:" and the list
 * under it). Used when writing the piece again did not get rid of it. The
 * piece is left alone if the cut would take more than half of it.
 */
export function cutSelfCritique(data: string, kind?: string) {
  if (kind !== "review" && kind !== "test") return data;
  const lines = data.split("\n");
  const at = lines.findIndex((l) => CRITIQUE_HEADING.test(l.trim()));
  if (at < 1) return data;
  const kept = lines.slice(0, at).join("\n").trim();
  return kept.length >= data.trim().length * 0.5 && kept.length >= 200 ? kept : data;
}
export const givesAnswerAway = (data: string, kind?: string) => (kind === "review" || kind === "test") && SELF_CRITIQUE.test(data);

/**
 * True when a task has no real material to work from: empty or a placeholder,
 * only the task text again, the same material an earlier task already used, or
 * less than its activity needs (a two-sentence "report" to review, a table of
 * three rows to analyse).
 */
export function thinMaterial(data: string, scenario = "", kind?: string, earlier: string[] = []) {
  const d = data.trim();
  const need = kind && kind in ACTIVITY_MATERIAL ? ACTIVITY_MATERIAL[kind as keyof typeof ACTIVITY_MATERIAL] : null;
  if (need && need.minChars === 0) return false;
  return (
    d.length < Math.max(60, need?.minChars ?? 0) ||
    (need?.minRows != null && dataRows(d) < need.minRows) ||
    (/https?:\/\//i.test(d) && d.length < 500) ||
    /^(no|none|n\/a|not)\b[^\n]{0,80}$/i.test(d) ||
    /\[(included|attached|see|refer)[^\]]*\]/i.test(d) ||
    repeatedShare(d, scenario) > 0.6 ||
    givesAnswerAway(d, kind) ||
    (need != null && kind !== "communicate" && (FRESH_KINDS.has(kind ?? "") ? reusedMaterial(d, earlier) : earlier.some((e) => e.trim() && sameText(e, d))))
  );
}

/**
 * Takes out of the task text whatever the material already says, so the brief
 * is not printed twice: once in the scenario and again under "Data and
 * materials". Lines and sentences that are mostly in the material go; the
 * rest of the scenario stays. If nothing would be left, the scenario's first
 * sentence is kept.
 */
export function stripRepeated(scenario: string, data: string) {
  if (words(data).length < RUN) return scenario.trim();
  const pieces = scenario.split(/\n+|(?<![\s(](?:Mr|Mrs|Ms|Dr|Prof|No|vs|etc|e\.g|i\.e)\.)(?<=[.!?])\s+(?=[A-Z'"\-\d])/).map((p) => p.trim()).filter(Boolean);
  // Only pieces long enough to be a real repeat are judged; short lead-ins stay.
  // A list whose items went leaves its numbers behind ("1. 2. 3."): those go too.
  const marker = (p: string) => /^(?:\(?\d{1,2}[.)]|[-•*])$/.test(p);
  const kept = pieces.filter((p) => !marker(p) && (words(p).length < 6 || repeatedShare(p, data) < 0.5));
  const text = kept.join(" ").trim();
  return text.length >= 40 ? text : (pieces[0] ?? scenario).trim();
}

/**
 * Puts the written tasks in the planned order. The model sometimes writes the
 * day's tasks in another order than the plan lists them; matching by title
 * first keeps a planned title on the task it was written for.
 */
export function matchToPlan<T extends { title: string }>(written: T[], plannedTitles: string[]): T[] {
  const key = (t: string) => words(t).join(" ");
  const left = [...written];
  const take = (i: number) => left.splice(i, 1)[0];
  const exact = plannedTitles.map((title) => {
    const i = left.findIndex((t) => key(t.title) === key(title));
    return i === -1 ? null : take(i);
  });
  return exact.map((t) => t ?? (left.length ? take(0) : null)).filter((t): t is T => t !== null);
}

/** One task's material, written again on its own when the first attempt was thin. */
export const MaterialSchema = z.object({
  data: z.string().describe("The complete material the person works from, written out in full. Only the material: no instructions, no restating of the task."),
});

/**
 * A revision replaces the first answer, so it has to be the whole answer
 * again. One that is a fraction of the first answer's length, with no files,
 * is a note about changes, not the work.
 */
export const NOTE_REVISION_CAP = 50;
export function isNoteRevision(firstAnswer: string, revision: string, hasFiles: boolean) {
  const first = firstAnswer.trim().length;
  const next = revision.trim().length;
  return !hasFiles && first >= 400 && next < first * 0.4;
}

export function tidyDayPlan(p: DayPlan, today = new Date()): DayPlan {
  // One shift for the whole day, so tasks that share dates stay in step.
  const flat = recentDates(upTo(p.tasks, 3).flatMap((t) => [t.scenario, cleanMaterial(t.data), t.deliverable]), today);
  return {
    ...p,
    tasks: upTo(p.tasks, 3).map((t, i) => ({
      ...t,
      scenario: stripRepeated(flat[i * 3], flat[i * 3 + 1]),
      data: flat[i * 3 + 1],
      deliverable: flat[i * 3 + 2],
      skills: upTo(t.skills, 3),
      rubric: upTo(t.rubric, 4),
      estimatedMinutes: clamp(t.estimatedMinutes, 10, 90),
    })),
  };
}

/** The label always follows the score, so a review can't say "Exceeds" beside an 85. */
export function verdictFor(score: number): Review["verdict"] {
  return score >= 90 ? "exceeds" : score >= 70 ? "meets" : "needs_work";
}

/** The model sometimes writes "none" as a list item instead of leaving the list empty. */
const NOTHING = /^(none|n\/?a|nothing|no improvements?|nil|-)?[.!]?$/i;

export function tidyReview(r: Review): Review {
  return {
    ...r,
    score: clamp(r.score, 0, 100),
    skillScores: upTo(r.skillScores, 3).map((s) => ({ ...s, score: clamp(s.score, 1, 5) })),
    whatWorked: upTo(r.whatWorked, 3),
    toImprove: upTo(r.toImprove.filter((t) => !NOTHING.test(t.trim())), 3),
  };
}

export function tidyFinalReview(f: FinalReview): FinalReview {
  return {
    ...f,
    cvBullets: upTo(f.cvBullets ?? [], 4)
      .map((b) => b.replace(/^[\s\-*\u2022\d.)]+/, "").trim())
      .filter((b) => b.length >= 20),
    strengths: upTo(f.strengths, 4),
    growthAreas: upTo(f.growthAreas, 3),
    skillLevels: upTo(f.skillLevels, 8).map((s) => ({ ...s, level: clamp(s.level, 1, 5) })),
    nextSteps: upTo(f.nextSteps, 4),
  };
}

export type ProofSnapshot = {
  candidateName: string;
  issuedAt: string;
  seniority: Seniority;
  role: Pick<Role, "jobTitle" | "companyName" | "companyIsFictional" | "industry" | "location" | "skills"> & {
    managerName: string;
    managerTitle: string;
  };
  averageScore: number;
  /** How many days the simulation ran: 5 for a full week, 2 for an employer's short version. Missing on older proofs (5). */
  totalDays?: number;
  /** How many follow-up answers passed, out of how many were asked. Missing on older proofs. */
  explained?: { passed: number; weak: number; failed: number; total: number };
  days: {
    day: number;
    focus: string;
    tasks: {
      title: string;
      deliverable: string;
      submission: string;
      score: number | null;
      /** Score of the first attempt when the task was revised, else null. Missing on older proofs. */
      revisedFrom?: number | null;
      /** Browser signals for the final attempt. Missing on older proofs. */
      signals?: WorkSignals | null;
      /** The manager's surprise follow-up question and the timed answer. Missing on older proofs. */
      followUp?: { question: string; answer: string | null; seconds: number | null; grade?: FollowUpGrade | null; note?: string | null } | null;
      /** The score before a failed follow-up capped it. Missing when not capped. */
      cappedFrom?: number | null;
      /** Files handed in with the final attempt, with hashes so the proof covers them. Missing on older proofs. */
      files?: { id: string; name: string; mediaType: string; size: number; sha256: string }[];
      skillScores: Review["skillScores"];
    }[];
  }[];
  finalReview: FinalReview;
};

export type WorkSignals = { activeSeconds: number; typedChars: number; pastedChars: number };
