import assert from "node:assert/strict";
import { test } from "node:test";
import { FOLLOWUP_FAIL_CAP, capRating, cappedScore, obviouslyEmpty, ratingCeiling, skillLevelsFromTasks } from "../src/lib/followup.ts";
import { countedAttempt, describeSignals, revisionGrowth } from "../src/lib/growth.ts";
import { cleanMaterial, matchToPlan, stripRepeated, isFillTitle, isNoteRevision, repeatedShare, recentDates, cutSelfCritique, givesAnswerAway, reusedMaterial, thinMaterial, tidyDayPlan, tidyFinalReview, tidyReview, tidyWeekPlan, shortWeekPlan, cvEntryText, verdictFor, type WeekPlan } from "../src/lib/schemas.ts";
import { rankCandidates } from "../src/lib/ranking.ts";
import { safeNext } from "../src/lib/next-path.ts";
import { filterHitMessage, findFilterHit } from "../src/lib/host-filter.ts";
import { classifyFile, isGradable } from "../src/lib/files.ts";
import { dropRepeats, looksLikeCsv, joinScenario, repeatsEarlier, splitScenario } from "../src/lib/task-data.ts";

test("a failed follow-up caps the task score, other grades leave it alone", () => {
  assert.equal(cappedScore(88, "fail"), FOLLOWUP_FAIL_CAP);
  assert.equal(cappedScore(40, "fail"), 40);
  assert.equal(cappedScore(88, "weak"), 88);
  assert.equal(cappedScore(88, "pass"), 88);
  assert.equal(cappedScore(88, null), 88);
  assert.equal(cappedScore(null, "fail"), null);
});

test("throwaway follow-up answers are caught without asking the AI", () => {
  for (const a of ["", "  ", "ok", "??", "(no answer)", "..."]) assert.equal(obviouslyEmpty(a), true, a);
  for (const a of ["I don't know", "Vitamin B12", "The sun stands for morning"]) assert.equal(obviouslyEmpty(a), false, a);
});

test("the overall rating cannot hide failed follow-ups", () => {
  assert.equal(ratingCeiling(0, 11), "Outstanding");
  assert.equal(ratingCeiling(1, 11), "Strong");
  assert.equal(ratingCeiling(2, 11), "Solid");
  assert.equal(ratingCeiling(4, 11), "Developing");
  assert.equal(capRating("Outstanding", "Strong"), "Strong");
  assert.equal(capRating("Solid", "Developing"), "Developing");
  assert.equal(capRating("Developing", "Outstanding"), "Developing");
});

test("growth is the average gain on revised tasks only", () => {
  assert.equal(revisionGrowth([{ revisedFrom: null, score: 80 }]), null);
  assert.deepEqual(
    revisionGrowth([
      { revisedFrom: 10, score: 85 },
      { revisedFrom: 15, score: 80 },
      { revisedFrom: null, score: 88 },
    ]),
    { gain: 70, count: 2 },
  );
});

test("work signals always say something, in plain words", () => {
  assert.equal(describeSignals({ activeSeconds: 0, typedChars: 0, pastedChars: 0 }, true), "under a minute on task · handed in as files, nothing typed");
  assert.equal(describeSignals({ activeSeconds: 130, typedChars: 0, pastedChars: 300 }), "about 2 min on task · all pasted");
  assert.equal(describeSignals({ activeSeconds: 30, typedChars: 50, pastedChars: 0 }), "under a minute on task · all typed");
  assert.match(describeSignals({ activeSeconds: 600, typedChars: 50, pastedChars: 50 }), /partly pasted \(50% typed\)/);
});

test("AI output that is slightly off is tidied, not rejected", () => {
  const plan = tidyDayPlan({
    focus: "Wrap-up",
    managerBrief: "Morning",
    tasks: [{ title: "T", scenario: "S", data: "D", deliverable: "X", skills: ["a", "b", "c", "d"], rubric: ["1", "2", "3", "4", "5"], estimatedMinutes: 120.4 }],
  });
  assert.equal(plan.tasks[0].skills.length, 3);
  assert.equal(plan.tasks[0].rubric.length, 4);
  assert.equal(plan.tasks[0].estimatedMinutes, 90);

  const review = tidyReview({
    addressesTask: true,
    score: 104,
    verdict: "exceeds",
    skillScores: [{ skill: "a", score: 7, comment: "" }],
    whatWorked: [],
    toImprove: ["none", "N/A.", "Name the order number in the first line."],
    managerNote: "",
    followUpQuestion: "Why?",
  });
  assert.deepEqual(review.toImprove, ["Name the order number in the first line."]);
  assert.equal(review.score, 100);
  assert.equal(review.skillScores[0].score, 5);

  const final = tidyFinalReview({
    rating: "Solid",
    summary: "",
    strengths: ["1", "2", "3", "4", "5"],
    growthAreas: [],
    skillLevels: [{ skill: "a", level: 0, evidence: "" }],
    reference: "",
    nextSteps: [],
  });
  assert.equal(final.strengths.length, 4);
  assert.equal(final.skillLevels[0].level, 1);
});

test("files are sorted into what the manager can and cannot open", () => {
  assert.equal(classifyFile("post.PNG", "").kind, "image");
  assert.equal(classifyFile("brief.pdf", "").kind, "document");
  assert.equal(classifyFile("data.csv", "").kind, "text");
  assert.equal(classifyFile("main.tf", "").kind, "text");
  assert.equal(classifyFile("deck.pptx", "").kind, "other");
  assert.equal(isGradable(classifyFile("deck.pptx", "").kind), false);
  // A web page or vector image is never opened in the browser as itself.
  assert.equal(classifyFile("page.html", "text/html").mediaType, "text/plain");
  assert.equal(classifyFile("logo.svg", "image/svg+xml").kind, "other");
});

test("task material is stored with the scenario and read back intact", () => {
  const joined = joinScenario("Do the thing.", "a,b\n1,2");
  assert.deepEqual(splitScenario(joined), { text: "Do the thing.", data: "a,b\n1,2" });
  assert.deepEqual(splitScenario("No data here."), { text: "No data here.", data: "" });
  assert.equal(looksLikeCsv("a,b\n1,2\n3,4"), true);
  assert.equal(looksLikeCsv("Price: N500, sold in Lagos\nAudience: families"), false);
});

test("the review label follows the score", () => {
  assert.equal(verdictFor(95), "exceeds");
  assert.equal(verdictFor(90), "exceeds");
  assert.equal(verdictFor(85), "meets");
  assert.equal(verdictFor(70), "meets");
  assert.equal(verdictFor(69), "needs_work");
});

test("a parent-folder path is found before the host's filter blocks it", () => {
  assert.equal(findFilterHit("import { db } from './db';", "a.ts"), null);
  assert.equal(findFilterHit("See the notes... then continue.", "Your answer"), null);
  const hit = findFilterHit("line one\nimport { db } from '../db';", "a.ts");
  assert.deepEqual(hit, { where: "a.ts", line: 2, text: "import { db } from '../db';" });
  assert.match(filterHitMessage(hit!), /a\.ts, line 2/);
});

test("a lower revision never replaces a better first attempt", () => {
  assert.deepEqual(countedAttempt([{ score: 95 }, { score: 90 }]), { counted: { score: 95 }, revisedFrom: null });
  assert.deepEqual(countedAttempt([{ score: 15 }, { score: 90 }]), { counted: { score: 90 }, revisedFrom: 15 });
  assert.deepEqual(countedAttempt([{ score: 80 }]), { counted: { score: 80 }, revisedFrom: null });
  assert.deepEqual(countedAttempt([]), { counted: undefined, revisedFrom: null });
});

test("skill levels come from the task reviews, limited by follow-ups", () => {
  const levels = skillLevelsFromTasks([
    { skillScores: [{ skill: "SQL", score: 5 }], grade: "pass" },
    { skillScores: [{ skill: "sql", score: 5 }, { skill: "Code review", score: 5 }], grade: "fail" },
    { skillScores: [{ skill: "Code review", score: 4 }], grade: "weak" },
  ]);
  assert.equal(levels.get("sql"), 4);
  assert.equal(levels.get("code review"), 3);
});

test("a task that repeats an earlier one is dropped when the day stays full enough", () => {
  assert.equal(repeatsEarlier("Contribute to Code Review", ["Code Review"]), true);
  assert.equal(repeatsEarlier("Assist Kayode with a Critical Bug", ["Fix a Small Bug"]), false);
  const day = [{ title: "Build the Reminder Feature" }, { title: "Contribute to Code Review" }, { title: "Reply to a Clinic" }];
  assert.deepEqual(dropRepeats(day, ["Code Review"]).map((t) => t.title), ["Build the Reminder Feature", "Reply to a Clinic"]);
  assert.equal(dropRepeats(day.slice(0, 2), ["Code Review"]).length, 2);
});

test("a repeated activity is swapped for a new one, so the week keeps its length", () => {
  const t = (title: string, kind: WeekPlan[number]["tasks"][number]["kind"]) => ({ title, kind, brief: "", skills: ["SQL"] });
  const plan = tidyWeekPlan(
    [
      { day: 1, tasks: [t("Intro note", "introduce"), t("Reply to a customer", "communicate")] },
      { day: 2, tasks: [t("Log tickets", "document"), t("Reply to another customer", "communicate")] },
      { day: 3, tasks: [t("Fix the late deliveries", "fix"), t("Improve the template", "improve")] },
      { day: 4, tasks: [t("Prioritise the queue", "prioritise")] },
      { day: 5, tasks: [t("Week summary", "summarise")] },
    ],
    ["SQL", "Empathy"],
  )!;
  assert.deepEqual(plan.map((d) => d.tasks.length), [2, 2, 2, 2, 2]);
  const kinds = plan.flatMap((d) => d.tasks.map((x) => x.kind));
  assert.equal(new Set(kinds).size, kinds.length);
  assert.deepEqual(plan[1].tasks.map((x) => x.kind), ["document", "review"]);
  assert.equal(isFillTitle(plan[1].tasks[1].title), true);
  assert.deepEqual(plan[3].tasks[1].skills, ["Empathy"]);
  assert.equal(plan[4].tasks.at(-1)?.kind, "summarise");
  assert.equal(isFillTitle(plan[0].tasks[0].title) || isFillTitle(plan[2].tasks[0].title), false);
  assert.equal(tidyWeekPlan([{ day: 1, tasks: [t("Only day", "build")] }]), undefined);
});

test("material that only repeats the task text counts as empty", () => {
  const scenario = "You have received three customer issues. 1. Customer A reports that their order has not arrived despite the tracking showing it was delivered. 2. Customer B is complaining about the quality of the delivered groceries, stating that some items were damaged.";
  const copied = "Customer Issue 1: 'Customer A reports that their order has not arrived despite the tracking showing it was delivered.'\nCustomer Issue 2: 'Customer B is complaining about the quality of the delivered groceries, stating that some items were damaged.'";
  const real = "ticket,customer,order,placed,issue\n4411,Bola Ade,SR-20931,2026-12-27 09:14,Marked delivered 12:40 but nothing at the gate\n4412,Chidi Okeke,SR-20944,2026-12-27 10:02,Two cartons of eggs crushed\n4413,Amina Bello,SR-20951,2026-12-28 08:30,No confirmation email after card was charged";
  assert.ok(repeatedShare(copied, scenario) > 0.6);
  assert.equal(thinMaterial(copied, scenario), true);
  assert.equal(thinMaterial(real, scenario), false);
});

test("a one-line note is not a revision", () => {
  const first = "x".repeat(1200);
  assert.equal(isNoteRevision(first, "Added a line saying we are fixing the cause.", false), true);
  assert.equal(isNoteRevision(first, "y".repeat(1100), false), false);
  assert.equal(isNoteRevision(first, "See the attached file.", true), false);
  assert.equal(isNoteRevision("Short first answer.", "Shorter.", false), false);
});

test("task material is cleaned and empty material is spotted", () => {
  assert.equal(cleanMaterial("CSV data: 'id,date\\n1,2026-12-30\\n2,2026-12-31'"), "id,date\n1,2026-12-30\n2,2026-12-31");
  assert.equal(thinMaterial("No specific data required for this task."), true);
  assert.equal(thinMaterial("Bug report: booking fails.\nStack Trace: [Included in the report]\nImpact: patients cannot book."), true);
  assert.equal(thinMaterial("Pull request: https://github.com/carelink-health/backend/pull/123\nChanges:\n- Added a new table.\n- Added a new endpoint."), true);
  assert.equal(thinMaterial("id,date,clinic\n1,2026-12-30,Garki\n2,2026-12-31,Wuse\n3,2026-12-31,Maitama"), false);
});

test("material must be big enough for its kind of work and not reused", () => {
  const twoLines = "Here is Adeola's draft report: 'The transaction trends show a steady increase in the number of transactions over the past week. The average transaction amount has also increased.'";
  assert.equal(thinMaterial(twoLines, "", "review"), true);
  assert.equal(thinMaterial("SELECT transaction_id, customer_id, transaction_date, amount FROM transactions WHERE transaction_date BETWEEN '2026-12-22' AND '2026-12-28';", "", "improve"), true);
  const small = "date,source,visits,signups\n2026-12-22,organic,400,20\n2026-12-23,paid,300,30\n2026-12-24,organic,410,29";
  assert.equal(thinMaterial(small, "", "analyse"), true);
  const rows = Array.from({ length: 10 }, (_, i) => `2026-12-${10 + i},organic,${400 + i * 7},${20 + i},paid,${300 + i * 5},${30 + i}`).join("\n");
  const table = `date,source_a,visits_a,signups_a,source_b,visits_b,signups_b\n${rows}`;
  assert.equal(thinMaterial(table, "", "analyse"), false);
  assert.equal(thinMaterial(table, "", "analyse", [table]), true);
  assert.equal(thinMaterial("", "", "summarise"), false);
  assert.equal(thinMaterial("", "", "plan"), true);
});

test("a brief printed twice is cut from the task text, not the material", () => {
  const data = "- Target audience: Health-conscious individuals, families, and snack lovers.\n- Objective: Promote a new snack called 'Golden Crunch', a crunchy, nutritious snack made from whole grains and nuts.\n- Constraints: The post should be no longer than 150 words.";
  const scenario = `Boluwatife needs an Instagram post for our new snack by this afternoon. Here is the brief for the Instagram post:\n\n${data}`;
  const out = stripRepeated(scenario, data);
  assert.ok(out.startsWith("Boluwatife needs an Instagram post"));
  assert.equal(out.includes("Health-conscious"), false);
  assert.ok(repeatedShare(data, out) < 0.2);
  const plain = "Reply to the customer below. Keep it short and give a clear next step.";
  assert.equal(stripRepeated(plain, "Hi, my order SR-20931 was marked delivered at 12:40 but nothing arrived. Bola"), plain);
});

test("written tasks keep their own titles when the model changes the order", () => {
  const written = [{ title: "Create WhatsApp message", n: 1 }, { title: "Summarise week's work", n: 2 }];
  assert.deepEqual(matchToPlan(written, ["Summarise week's work", "Explain a change"]).map((t) => t.n), [2, 1]);
  assert.deepEqual(matchToPlan(written, ["Plan the launch", "Review the draft"]).map((t) => t.n), [1, 2]);
  assert.equal(matchToPlan(written, ["Only one"]).length, 1);
});

test("the summary closes its day and partial repeats are cut from the task text", () => {
  const t = (title: string, kind: WeekPlan[number]["tasks"][number]["kind"]) => ({ title, kind, brief: "", skills: ["SQL"] });
  const plan = tidyWeekPlan([
    { day: 1, tasks: [t("First reply", "communicate"), t("Intro", "introduce")] },
    { day: 2, tasks: [t("Build", "build"), t("Fix", "fix")] },
    { day: 3, tasks: [t("Review", "review"), t("Plan", "plan")] },
    { day: 4, tasks: [t("Design", "design"), t("Test", "test")] },
    { day: 5, tasks: [t("Summary", "summarise"), t("Another build", "build")] },
  ])!;
  assert.equal(plan[0].tasks[0].kind, "introduce");
  assert.equal(plan[4].tasks.at(-1)?.kind, "summarise");
  const data = "Special Offer: Buy one 'Golden Crunch' and get another at 50% off.\nOffer valid until 31 December 2026.\nHealth benefits: Made from whole grains and nuts.\nTone: Friendly and engaging.";
  const scenario = "Write a message for WhatsApp informing customers about a special offer. Use the following rough notes and details: Special Offer: Buy one 'Golden Crunch' and get another at 50% off. Offer valid until 31 December 2026. Mention the health benefits and keep it friendly.";
  const out = stripRepeated(scenario, data);
  assert.equal(out.includes("50% off"), false);
  assert.ok(out.includes("Write a message for WhatsApp"));
  assert.ok(out.includes("Mention the health benefits"));
});

test("the short version keeps day one and takes the core tasks of days two and three", () => {
  const t = (title: string, kind: string) => ({ title, kind, brief: "", skills: ["SQL"] }) as WeekPlan[number]["tasks"][number];
  const week: WeekPlan = [
    { day: 1, tasks: [t("Intro", "introduce"), t("Small fix", "fix")] },
    { day: 2, tasks: [t("Build report", "build"), t("Test it", "test")] },
    { day: 3, tasks: [t("Analyse drop", "analyse"), t("Design", "design")] },
    { day: 4, tasks: [t("Reply", "communicate"), t("Prioritise", "prioritise")] },
    { day: 5, tasks: [t("Document", "document"), t("Week summary", "summarise")] },
  ];
  const short = shortWeekPlan(week);
  assert.equal(short.length, 2);
  assert.deepEqual(short[0].tasks.map((x) => x.title), ["Intro", "Small fix"]);
  assert.deepEqual(short[1].tasks.map((x) => x.title), ["Build report", "Analyse drop"]);
  // A week whose day two is thin still gives two core tasks, never the summary.
  const thin = shortWeekPlan([week[0], { day: 2, tasks: [] }, { day: 3, tasks: [t("Week summary", "summarise")] }, week[3], week[4]]);
  assert.deepEqual(thin[1].tasks.map((x) => x.title), ["Reply", "Prioritise"]);
});

test("candidates are ranked finished first, by score, then by how much they could explain", () => {
  const run = (name: string, score: number | null, passed: number, running: number | null = null) => ({ name, status: score == null ? ("active" as const) : ("completed" as const), runningScore: running, proof: score == null ? null : { averageScore: score, explained: { passed, total: 10 } } });
  const order = rankCandidates([run("working", null, 0, 95), run("b", 80, 4), run("a", 80, 9), run("top", 91, 2), run("new", null, 0)]).map((r) => r.name);
  assert.deepEqual(order, ["top", "a", "b", "working", "new"]);
});

test("only a plain path on this site is accepted as the place to go after sign-in", () => {
  assert.equal(safeNext("/j/junior-analyst-1a2b"), "/j/junior-analyst-1a2b");
  for (const bad of ["//evil.example", "https://evil.example", "/j/x?y=1", "j/x", "", undefined]) assert.equal(safeNext(bad), undefined, String(bad));
});

test("the CV entry says the job was simulated and carries the proof link", () => {
  const tidy = tidyFinalReview({ rating: "Strong", summary: "", strengths: [], growthAreas: [], skillLevels: [], reference: "", nextSteps: [], cvBullets: ["- Found the cause of a rise in refunds, scoring 88/100, by comparing channels", "2. short", "• Wrote a how-to note used by the support team, scoring 90/100, by testing each step"] });
  assert.deepEqual(tidy.cvBullets, ["Found the cause of a rise in refunds, scoring 88/100, by comparing channels", "Wrote a how-to note used by the support team, scoring 90/100, by testing each step"]);
  const text = cvEntryText({ role: { jobTitle: "Junior Data Analyst", companyName: "Kudipay" } as never, issuedAt: "2026-12-29T10:00:00Z", averageScore: 88, totalDays: 2, finalReview: tidy }, "https://example.test/proof/x");
  const lines = text.split("\n");
  assert.equal(lines[0], "Junior Data Analyst (simulated 2-day work sample), Kudipay");
  assert.match(lines[1], /ProofShift job simulation, December 2026\. Average score 88\/100\./);
  assert.equal(lines.at(-1), "Verified proof of work: https://example.test/proof/x");
  assert.equal(lines.length, 5);
  // Proofs from before the CV entry existed still tidy cleanly.
  assert.deepEqual(tidyFinalReview({ rating: "Solid", summary: "", strengths: [], growthAreas: [], skillLevels: [], reference: "", nextSteps: [] }).cvBullets, []);
});

test("material shown before, or that lists its own faults, is written again", () => {
  const rows = ["2026-12-25,T12345,1500,Mobile Money,C123", "2026-12-25,T12346,2000,Bank Transfer,C124", "2026-12-26,T12347,500,Mobile Money,C125", "2026-12-26,T12348,3000,Bank Transfer,C126", "2026-12-27,T12349,2500,Mobile Money,C127", "2026-12-27,T12350,1000,Bank Transfer,C128", "2026-12-28,T12351,3500,Mobile Money,C129", "2026-12-28,T12352,4000,Bank Transfer,C130", "2026-12-29,T12353,1500,Mobile Money,C131", "2026-12-29,T12354,2000,Bank Transfer,C132"];
  const first = ["Date,Transaction_ID,Amount,Payment_Method,Customer_ID", ...rows].join("\n");
  const changed = first.replace("T12346,2000", "T12345,-2000").replace("T12354,2000", "T12354,-2000");
  const fresh = ["Date,Ticket,Channel,Minutes_To_Reply,Agent", "2026-12-28,K-4410,Chat,4,Bisi", "2026-12-28,K-4411,Email,95,Tunde", "2026-12-29,K-4412,Chat,6,Bisi", "2026-12-29,K-4413,Phone,2,Ngozi", "2026-12-30,K-4414,Email,240,Tunde", "2026-12-30,K-4415,Chat,5,Ngozi", "2026-12-31,K-4416,Email,180,Tunde", "2026-12-31,K-4417,Chat,3,Bisi", "2026-12-31,K-4418,Phone,1,Ngozi"].join("\n");
  assert.equal(reusedMaterial(changed, [first]), true);
  assert.equal(reusedMaterial(fresh, [first]), false);
  assert.equal(thinMaterial(changed, "", "fix", [first]), true);
  assert.equal(thinMaterial(fresh, "", "analyse", [first]), false);
  const honest = "The A/B test ran for two weeks with 1,000 customers in each group. Average transaction value rose 10% for customers using the new feature, which is statistically significant.";
  assert.equal(givesAnswerAway(honest, "review"), false);
  assert.equal(givesAnswerAway(`${honest} However, the draft did not provide any information on the confidence level.`, "review"), true);
  assert.equal(givesAnswerAway(`${honest} In summary, there are several areas for improvement.`, "test"), true);
  assert.equal(givesAnswerAway("Bug report: the report does not load for customers on mobile.", "fix"), false);
});

test("a list emptied from the task text does not leave its numbers behind", () => {
  const data = "Requestor,Request,Deadline\nAdeola Adeyinka,Report on customer feedback for a new feature,Tomorrow\nKayode Adeyemi,Help with a complex SQL query,End of the week\nChioma Nwosu,Update on the weekly report,End of the day\nCustomer Support Team,Fix a bug in the payment system,Immediate";
  const scenario = "You have received four requests from different teammates, each with a different deadline. Here are the requests: 1. Adeola Adeyinka needs a report on customer feedback for a new feature by tomorrow. 2. Kayode Adeyemi needs help with a complex SQL query by the end of the week. 3. Chioma Nwosu needs an update on the weekly report by the end of the day. 4. Customer Support Team needs you to fix a bug in the payment system, immediate.";
  const out = stripRepeated(scenario, data);
  assert.doesNotMatch(out, /\b[1-4]\.\s*(?:[1-4]\.|$)/);
  assert.match(out, /four requests/);
});

test("dates from past years are moved up to now, all by the same amount", () => {
  const today = new Date("2027-01-01T08:00:00Z");
  const [table, text] = recentDates(["Date,Customer,Amount\n2023-12-01,Bola Ade,2000\n2023-12-07,Tunde Obi,2023", "Merchant report for December 2023, from December 1, 2023 to 31 Dec 2023."], today);
  assert.equal(table, "Date,Customer,Amount\n2026-12-01,Bola Ade,2000\n2026-12-07,Tunde Obi,2023");
  assert.equal(text, "Merchant report for December 2026, from December 1, 2026 to 31 Dec 2026.");
  const fresh = ["2026-12-28,K-4410,Chat", "Due 5 January 2027"];
  assert.deepEqual(recentDates(fresh, today), fresh);
  assert.deepEqual(recentDates(["No dates here, amount 2024"], today), ["No dates here, amount 2024"]);
});

test("a note that tells the person the draft has faults is removed, and Mr. does not end a sentence", () => {
  const draft = "Key Findings:\n- Merchant M1 had the highest transaction count.\n\n(Note: The data analysis section contains incorrect information and the key findings section has errors.)";
  assert.doesNotMatch(cleanMaterial(draft), /Note:/);
  assert.match(cleanMaterial("Bug report\nNote: the error appears only on mobile."), /Note: the error/);
  const data = "Name: Mr. Olufemi Adeyemi\nEmail: olufemi.adeyemi@example.com\nPhone: +234 803 123 4567\nTask,Status,Deadline\nDesign Mockups,Completed,2026-12-15";
  const out = stripRepeated("Adeola has asked you to help update the plan for the launch. The plan must go to the customer, Mr. Olufemi Adeyemi, who is waiting for it.", data);
  assert.doesNotMatch(out, /Mr\.$/);
  assert.match(out, /Mr\. Olufemi Adeyemi, who is waiting/);
});

test("a draft that ends by listing its own faults loses that list", () => {
  const body = "Dashboard Draft:\n\n1. Total Transactions: A bar chart illustrating the number of transactions processed each day, with labels for the counts.\n\n2. Average Transaction Value: A line chart depicting the average transaction value over the week, with data points joined by a smooth line.\n\n3. New Merchants: A pie chart representing the proportion of new merchants who signed up during the week.";
  const draft = `${body}\n\nHowever, upon review, the following issues were identified:\n\n- The bar chart has overlapping labels.\n- The line chart lacks a y-axis label.`;
  assert.equal(givesAnswerAway(draft, "review"), true);
  assert.equal(cutSelfCritique(draft, "review"), body);
  assert.equal(cutSelfCritique(draft, "analyse"), draft);
  assert.equal(cutSelfCritique(body, "review"), body);
  assert.doesNotMatch(cleanMaterial("Date,Merchant ID,Transactions\n2026-12-22,M123,50\n2026-12-23,M123,45\n\nNote: The data shows a consistent drop in transactions for Merchant M123 over the past 10 days."), /Note/);
});
