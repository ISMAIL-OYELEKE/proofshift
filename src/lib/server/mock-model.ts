import "server-only";
import { ACTIVITIES } from "@/lib/schemas";
import type {
  LanguageModelV4,
  LanguageModelV4CallOptions,
  LanguageModelV4StreamPart,
  LanguageModelV4Usage,
} from "@ai-sdk/provider";

// Test mode: a stand-in model that returns realistic, schema-valid answers without
// calling Bedrock. Turn it on with AI_MOCK=1 to click through the whole week
// (role, days, reviews, final review, proof page) when Bedrock isn't available.

const usage: LanguageModelV4Usage = {
  inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 0, text: 0, reasoning: 0 },
};
const stop = { unified: "stop" as const, raw: "stop" };

function promptText(options: LanguageModelV4CallOptions): string {
  return options.prompt
    .map((m) => {
      if (typeof m.content === "string") return m.content;
      return m.content.map((p) => ("text" in p && typeof p.text === "string" ? p.text : "")).join("\n");
    })
    .join("\n");
}

function lastUserText(options: LanguageModelV4CallOptions): string {
  const user = options.prompt.filter((m) => m.role === "user").at(-1);
  if (!user) return "";
  return user.content.map((p) => ("text" in p && typeof p.text === "string" ? p.text : "")).join("\n");
}

function field(text: string, label: string): string | undefined {
  return text.match(new RegExp(`^${label}:\\s*(.+)$`, "m"))?.[1]?.trim();
}

function between(text: string): string {
  return text.match(/"""\n?([\s\S]*?)\n?"""/)?.[1]?.trim() ?? "";
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

function skillNames(text: string): string[] {
  const listed = field(text, "Skills assessed");
  const names = listed
    ? listed.split(";").map((s) => s.split(":")[0].trim()).filter(Boolean)
    : [];
  return names.length ? names : DEFAULT_SKILLS.map((s) => s.name);
}

const DEFAULT_SKILLS = [
  { name: "Problem solving", description: "Breaks a problem down and works out a sensible fix." },
  { name: "Written communication", description: "Writes clear, short updates and emails for the audience." },
  { name: "Technical execution", description: "Does the core hands-on work of the role accurately." },
  { name: "Attention to detail", description: "Checks work and catches mistakes before they ship." },
  { name: "Prioritisation", description: "Decides what matters most when time is short." },
];

const TITLE_WORDS =
  /(engineer|analyst|developer|officer|manager|assistant|associate|designer|specialist|intern|executive|coordinator|accountant|administrator|consultant|writer|marketer|representative|technician|scientist)/i;

function guessTitle(ad: string, typedRoleOnly: boolean): string {
  const lines = ad.split("\n").map((l) => l.replace(/^(job\s*title|role|position)\s*[:\-]\s*/i, "").trim()).filter(Boolean);
  if (typedRoleOnly) return (lines[0] ?? "Graduate Analyst").slice(0, 70);
  return (lines.find((l) => TITLE_WORDS.test(l) && l.length <= 80) ?? lines[0] ?? "Graduate Analyst").slice(0, 70);
}

function guessCompany(ad: string): string | undefined {
  const labelled = ad.match(/^\s*company\s*[:\-]\s*(.+)$/im)?.[1];
  if (labelled) return labelled.trim().slice(0, 60);
  const at = ad.match(/\b(?:at|join)\s+([A-Z][\w&.]*(?:\s+[A-Z][\w&.]*){0,3})/)?.[1];
  return at?.trim();
}

function mockRole(text: string) {
  const ad = between(text);
  const typedRoleOnly = /has no job ad/.test(text);
  const jobTitle = guessTitle(ad, typedRoleOnly);
  const company = typedRoleOnly ? undefined : guessCompany(ad);
  return {
    jobTitle,
    companyName: company ?? "Lagoon Works Ltd",
    companyIsFictional: !company,
    companyDescription:
      "A growing Lagos-based company that builds practical digital services for small and medium businesses. Its customers are retailers, logistics firms and fintech start-ups across West Africa.",
    industry: "Technology services",
    location: "Lagos, Nigeria",
    manager: {
      name: "Adaeze Okafor",
      title: "Team Lead",
      style: "Direct and encouraging; cares about clear updates and finishing what you start.",
    },
    team: [
      { name: "Tunde Bakare", role: "Senior colleague" },
      { name: "Chioma Eze", role: "Project coordinator" },
    ],
    tools: ["Google Workspace", "Slack", "Jira"],
    skills: DEFAULT_SKILLS,
    weekGoal: `Deliver small, real pieces of ${jobTitle} work and show you can take feedback and improve by Friday.`,
    weekPlan: [1, 2, 3, 4, 5].map((day) => ({
      day,
      tasks: (DAY_TASKS[day] ?? []).map((t, i) => ({ title: t.title, kind: ACTIVITIES[((day - 1) * 3 + i) % ACTIVITIES.length], brief: t.deliverable, skills: [DEFAULT_SKILLS[(day + i) % DEFAULT_SKILLS.length].name] })),
    })),
  };
}

const DAY_TASKS: Record<number, { title: string; deliverable: string }[]> = {
  1: [
    { title: "Introduce yourself to the team", deliverable: "A short Slack message (80 to 150 words) introducing yourself and what you hope to learn." },
    { title: "Summarise the team's open tickets", deliverable: "A bullet list of the three tickets you would pick up first, with one line on why for each." },
  ],
  2: [
    { title: "Fix a recurring customer complaint", deliverable: "A short write-up of the likely cause and the steps you would take to fix it." },
    { title: "Write a status update for your manager", deliverable: "A five-line status update covering done, doing, and blocked." },
  ],
  3: [
    { title: "Choose between two approaches", deliverable: "A recommendation (150 to 250 words) choosing one approach and explaining the trade-off." },
    { title: "Spot the mistakes in a colleague's work", deliverable: "A list of every problem you find and how you would fix each one." },
  ],
  4: [
    { title: "Handle an urgent request from another team", deliverable: "A reply to the requester that sets expectations and a plan for the day." },
    { title: "Re-plan your day after a priority change", deliverable: "Your revised plan for the afternoon with a one-line reason for each change." },
  ],
  5: [
    { title: "Present your week to your manager", deliverable: "A short summary (150 to 250 words) of what you did, what you learned and what you would do next." },
    { title: "Hand over your open work", deliverable: "A handover note a teammate could pick up tomorrow without asking you questions." },
  ],
};

function mockDayPlan(text: string) {
  const day = clamp(Number(text.match(/Plan Day (\d)/)?.[1] ?? 1), 1, 5);
  const title = field(text, "Title")?.replace(/\s*\(.*\)$/, "") ?? "new hire";
  const company = field(text, "Company")?.split(".")[0]?.replace(" (fictional)", "") ?? "the company";
  const manager = field(text, "Manager")?.split(",")[0] ?? "Your manager";
  const skills = skillNames(text);
  const focus = ["", "Settle in and first win", "Core work of the role", "Judgement calls", "Teamwork under pressure", "Wrap up and present"][day];
  const tasks = DAY_TASKS[day].map((t, i) => ({
    title: t.title,
    scenario: `It's Day ${day} at ${company}. ${manager} has asked you, as the new ${title}, to take this on. A customer, a retail chain with 40 branches across Lagos and Abuja, has raised the same issue three times this month, and the team wants a fresh pair of eyes. You have the following notes from the team: the issue started after last month's update; it affects about 15% of users; Tunde thinks it is a configuration problem, while Chioma thinks it is a training issue on the customer's side. Nobody has written it up properly yet. Keep your answer practical and specific to this situation, and write it as you would for a real colleague.`,
    data: "branch,city,tickets_last_30_days,users_affected\nIkeja,Lagos,14,120\nLekki,Lagos,9,85\nWuse,Abuja,11,97\nGarki,Abuja,3,22\nYaba,Lagos,6,51",
    deliverable: t.deliverable,
    skills: [skills[(day + i) % skills.length], skills[(day + i + 1) % skills.length]],
    rubric: ["Answers exactly what was asked", "Specific to the situation, not generic", "Clear and easy to act on"],
    estimatedMinutes: 20 + i * 10,
  }));
  return {
    focus,
    managerBrief: `Good morning! Welcome to Day ${day}. Today is about ${focus.toLowerCase()}. I've put ${tasks.length} tasks on your board: "${tasks[0].title}" and "${tasks[1].title}". Take your time to read each scenario properly, and ask me in the task chat if anything is unclear. I'd rather you ask than guess. Aim to have both in by the end of the day, and remember that a clear, honest answer beats a long one. Looking forward to seeing what you come up with.`,
    tasks,
  };
}

function mockReview(text: string) {
  const submission = between(text);
  const words = submission.split(/\s+/).filter(Boolean).length;
  const revision = /This is a revision/.test(text);
  const score = clamp(42 + Math.min(40, words / 4) + (revision ? 10 : 0), 20, 96);
  const skills = (field(text, "Skills to score \\(use exactly these names\\)") ?? "Problem solving")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
  return {
    addressesTask: true,
    followUpQuestion: "Which part of your answer would you check first if a teammate disagreed with it, and why?",
    score,
    verdict: score >= 80 ? "exceeds" : score >= 60 ? "meets" : "needs_work",
    skillScores: skills.map((skill) => ({
      skill,
      score: clamp(score / 20, 1, 5),
      comment: score >= 60 ? "Shows a good grasp of this in practice." : "A start, but needs more depth and specifics.",
    })),
    whatWorked: [words > 60 ? "You gave a specific, structured answer." : "You answered the question directly."],
    toImprove: [words > 120 ? "Trim it slightly so the key point lands first." : "Add more detail tied to the scenario: names, numbers and next steps."],
    managerNote:
      score >= 80
        ? "This is strong work. It's clear, specific and I could act on it today. Keep this standard up."
        : score >= 60
          ? "Good effort. The core is right, but tie it more closely to the scenario next time."
          : "Thanks for getting this in. It's too thin for me to act on yet. Have another go with more detail.",
  };
}

function mockFinal(text: string) {
  const scores = [...text.matchAll(/score (\d+)/g)].map((m) => Number(m[1]));
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 60;
  const skills = [...new Set([...text.matchAll(/\[([^\]]+)\]/g)].flatMap((m) => m[1].split(",").map((s) => s.trim())))];
  const allSkills = [...skills, ...DEFAULT_SKILLS.map((s) => s.name)].filter((s, i, a) => a.indexOf(s) === i).slice(0, 5);
  const name = field(text, "Candidate name") ?? "The candidate";
  const rating = avg >= 85 ? "Outstanding" : avg >= 72 ? "Strong" : avg >= 58 ? "Solid" : "Developing";
  return {
    rating,
    summary: `${name} completed a full simulated first week with an average task score of ${Math.round(avg)}. They took on every task, responded to feedback, and their later work was more specific than their early work. They communicated clearly with the team and showed good judgement when priorities changed.`,
    strengths: ["Responds well to feedback", "Clear written communication"],
    growthAreas: ["Add more concrete numbers and examples to recommendations"],
    skillLevels: allSkills.map((skill) => ({
      skill,
      level: clamp(avg / 20, 1, 5),
      evidence: "Seen across this week's tasks and reviews.",
    })),
    reference: `${name} worked a simulated first week on my team and handled every task we gave them. Their work was honest, organised and improved noticeably after feedback, which is exactly what I look for in a new hire. They ask good questions rather than guessing, and they write updates that are easy to act on. I would be glad to have them on a real team.`,
    cvBullets: [
      `Resolved a recurring customer complaint, scoring ${Math.round(avg)}/100 in manager review, by tracing the cause across five branch records and proposing a fix`,
      "Chose between two delivery approaches, as measured by a manager-reviewed recommendation, by weighing cost, time and risk in a 200-word written case",
      "Re-planned a working day after an urgent request, as measured by all deadlines kept, by ranking four competing tasks and explaining the order",
    ],
    nextSteps: [
      { step: "Practise writing short, structured recommendations", resource: "Google Technical Writing courses (free)" },
      { step: "Build a small portfolio project in this field", resource: "freeCodeCamp" },
    ],
  };
}

function mockFollowUpGrade(text: string) {
  const answer = [...text.matchAll(/"""\n?([\s\S]*?)\n?"""/g)].at(-1)?.[1]?.trim() ?? "";
  const words = answer.split(/\s+/).filter(Boolean).length;
  if (words < 3) return { grade: "fail", reason: "The candidate did not give a real answer to the question." };
  if (words < 10 || /don'?t know/i.test(answer)) return { grade: "weak", reason: "The answer was too brief to show the candidate understands the work." };
  return { grade: "pass", reason: "The candidate explained the choice in their own words." };
}

function structured(options: LanguageModelV4CallOptions): string {
  const text = promptText(options);
  const schema = options.responseFormat?.type === "json" ? options.responseFormat.schema : undefined;
  const keys = Object.keys((schema as { properties?: Record<string, unknown> } | undefined)?.properties ?? {});
  if (keys.includes("jobTitle")) return JSON.stringify(mockRole(text));
  if (keys.includes("managerBrief")) return JSON.stringify(mockDayPlan(text));
  if (keys.includes("verdict")) return JSON.stringify(mockReview(text));
  if (keys.includes("grade")) return JSON.stringify(mockFollowUpGrade(text));
  if (keys.includes("reference")) return JSON.stringify(mockFinal(text));
  return "{}";
}

function chatReply(options: LanguageModelV4CallOptions): string {
  const asked = lastUserText(options).trim();
  return `Good question. ${asked.endsWith("?") ? "Here's how I'd think about it: " : ""}focus on what the scenario tells you, make a reasonable assumption where something is missing, and say what that assumption is. Keep it practical. If you're stuck on where to start, write three bullet points first, then turn them into your answer. (Test mode reply.)`;
}

export const mockModel: LanguageModelV4 = {
  specificationVersion: "v4",
  provider: "proofshift-test-mode",
  modelId: "test-mode",
  supportedUrls: {},
  async doGenerate(options) {
    const text = options.responseFormat?.type === "json" ? structured(options) : chatReply(options);
    return { content: [{ type: "text", text }], finishReason: stop, usage, warnings: [] };
  },
  async doStream(options) {
    const text = options.responseFormat?.type === "json" ? structured(options) : chatReply(options);
    const chunks = text.match(/.{1,24}(\s|$)/g) ?? [text];
    const parts: LanguageModelV4StreamPart[] = [
      { type: "stream-start", warnings: [] },
      { type: "text-start", id: "t" },
      ...chunks.map((delta): LanguageModelV4StreamPart => ({ type: "text-delta", id: "t", delta })),
      { type: "text-end", id: "t" },
      { type: "finish", finishReason: stop, usage },
    ];
    const stream = new ReadableStream<LanguageModelV4StreamPart>({
      async start(controller) {
        for (const part of parts) {
          controller.enqueue(part);
          await new Promise((r) => setTimeout(r, 15));
        }
        controller.close();
      },
    });
    return { stream };
  },
};
