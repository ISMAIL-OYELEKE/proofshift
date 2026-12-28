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
    .min(2)
    .max(3)
    .describe("Teammates the new hire will work with"),
  tools: z.array(z.string()).max(8).describe("Tools and software the ad mentions or the role clearly needs"),
  skills: z
    .array(z.object({ name: z.string(), description: z.string() }))
    .min(4)
    .max(6)
    .describe("The core skills the ad asks for, short names such as 'SQL reporting' or 'Customer communication'"),
  weekGoal: z.string().describe("One sentence: what the new hire should achieve by the end of the first week"),
});
export type Role = z.infer<typeof RoleSchema>;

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
            "Required for every task: the material the person works from. A CSV with a header row (5 to 15 rows) for numbers, records or analysis; otherwise the full text they need, such as product facts, audience and brand voice for content work, the customer's message for a reply, or the notes and details shared in a meeting or tool tour.",
          ),
        deliverable: z
          .string()
          .describe(
            "Exactly what to hand in, in one or two sentences. If it needs a tool (Canva, Excel, Power BI, Figma, the AWS console...), ask for a screenshot or PDF export and end with a typed fallback, such as 'No Canva? Describe the layout, image and colours in words.'",
          ),
        skills: z.array(z.string()).min(1).max(3).describe("Skill names, taken from the role's skills list"),
        rubric: z.array(z.string()).min(3).max(4).describe("What a strong submission does, as short criteria"),
        estimatedMinutes: z.number().int().min(10).max(90),
      }),
    )
    .min(2)
    .max(3),
});
export type DayPlan = z.infer<typeof DayPlanSchema>;

export const ReviewSchema = z.object({
  addressesTask: z
    .boolean()
    .describe("Decide this first. false if the submission answers a different task, is off-topic, empty, or just repeats the brief; true only if it is a real attempt at THIS task's deliverable"),
  score: z.number().int().min(0).max(100).describe("Overall score out of 100"),
  verdict: z.enum(["exceeds", "meets", "needs_work"]),
  skillScores: z
    .array(z.object({ skill: z.string(), score: z.number().int().min(1).max(5), comment: z.string() }))
    .min(1)
    .max(3),
  whatWorked: z.array(z.string()).max(3).describe("Up to 3 real strengths; empty if nothing in the submission works"),
  toImprove: z.array(z.string()).min(1).max(3),
  managerNote: z.string().describe("Two to four sentences from the manager, direct and specific, as a real manager would write"),
  followUpQuestion: z
    .string()
    .describe(
      "One short question about a specific choice, number or claim in THEIR submission that only the person who did the work could answer in two or three sentences, such as why they chose something or what they would check next. Not a request to redo the task.",
    ),
});
export type Review = z.infer<typeof ReviewSchema>;

export const FinalReviewSchema = z.object({
  rating: z.enum(["Outstanding", "Strong", "Solid", "Developing"]),
  summary: z.string().describe("Three to five sentences summarising the week's performance with specific evidence"),
  strengths: z.array(z.string()).min(2).max(4),
  growthAreas: z.array(z.string()).min(1).max(3),
  skillLevels: z
    .array(z.object({ skill: z.string(), level: z.number().int().min(1).max(5), evidence: z.string() }))
    .min(3)
    .max(6),
  reference: z
    .string()
    .describe("A short reference-style paragraph from the manager that an employer could read, honest and specific, 60 to 120 words"),
  nextSteps: z
    .array(z.object({ step: z.string(), resource: z.string().describe("A free resource to learn it, named, such as a well-known free course or documentation site") }))
    .min(2)
    .max(4),
});
export type FinalReview = z.infer<typeof FinalReviewSchema>;

export type ProofSnapshot = {
  candidateName: string;
  issuedAt: string;
  seniority: Seniority;
  role: Pick<Role, "jobTitle" | "companyName" | "companyIsFictional" | "industry" | "location" | "skills"> & {
    managerName: string;
    managerTitle: string;
  };
  averageScore: number;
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
      followUp?: { question: string; answer: string | null; seconds: number | null } | null;
      /** Files handed in with the final attempt, with hashes so the proof covers them. Missing on older proofs. */
      files?: { id: string; name: string; mediaType: string; size: number; sha256: string }[];
      skillScores: Review["skillScores"];
    }[];
  }[];
  finalReview: FinalReview;
};

export type WorkSignals = { activeSeconds: number; typedChars: number; pastedChars: number };
