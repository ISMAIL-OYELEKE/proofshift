# ProofShift

**Work the job before you get it. Show the proof.**

ProofShift turns any job ad into a realistic, AI-simulated first week at that company. A graduate pastes a real job ad (or just types the role they want), works five days of tasks set by an AI manager, gets a scored review on every hand-in, and finishes with a public, verifiable proof-of-work page and a ready-to-copy CV entry. Employers can use the same engine to send one link to every applicant and get a ranked list based on real work.

Built for the AWS **Amplify Your Ideas** hackathon · category: `#social-good`

**Live app:** https://proofshift.amplify.app

## The problem

Graduate unemployment in Nigeria is brutal, and "2 years of experience required" locks new graduates out of entry-level jobs. Internships are scarce, often unpaid, and depend on who you know. Employers cannot tell from a CV whether someone can actually do the work.

ProofShift gives anyone with a phone and a job ad a way to practise the real work of a role and prove it, for free.

## How it works

1. **Paste a job ad** or type a target role ("junior data analyst at a Lagos fintech"). The app builds the company, a manager, teammates, tools and the skills the ad asks for, and plans the whole week so no kind of task repeats.
2. **Work Day 1 to Day 5.** Each morning the manager sends a brief with about two tasks, each with the material needed to do it: customer messages, data tables, code with a real fault, a colleague's draft to review.
3. **Hand in real work.** Type the answer, or attach files from the real tool: images, PDF, Word, Excel, CSV, code. Files can be dragged in or pasted.
4. **Ask your manager.** A chat per task, in character, that clarifies but never does the work for you.
5. **Get reviewed.** Every hand-in gets a score out of 100, a score per skill, what worked, what to improve, and one revision.
6. **Answer one surprise question.** After each review the manager asks why you did something in your own answer. You have 90 seconds, typed, with pasting off.
7. **Earn your proof.** After Day 5 you get a manager's review, skill levels with evidence, and a public proof page with your actual work and a verification code. With an average of 70 or more you also get a CV entry: bullet points written only from work you handed in, clearly labelled as a simulated job and carrying the proof link.

### Hiring mode

An employer picks "I am hiring" at sign-up, pastes a job ad and chooses a full week (5 days) or a short version (2 days, 4 tasks). ProofShift writes the tasks once and gives the employer one link.

- Every candidate who opens the link works exactly the same tasks.
- The employer sees a ranked list: score, how many surprise questions each candidate could explain, and a link to the work behind every score.
- The employer sees each candidate's email and can copy the emails of the top 5 or top 10. Candidates are told this before they start. The email never appears on the public proof page.
- A job can be closed to new candidates and opened again.

### Measurable improvement

Growth is measured on revisions: the same task before and after the manager's feedback. The gain is shown on the proof page, together with how many surprise questions the candidate could explain.

## Architecture

| Part | Technology |
| --- | --- |
| Frontend and server routes | Next.js 16 (App Router, TypeScript, Tailwind CSS 4) |
| Hosting | AWS Amplify (Gen 3) on the free Basic plan, CDN and managed HTTPS |
| Sign-in | Amplify managed sign-in: email and password, email verification, password reset |
| Database | Amplify managed PostgreSQL with row level security |
| AI | Amazon Bedrock (Amazon Nova Pro) through an Amplify integration, AI SDK |

**Trust model.** The browser never reads or writes the database. Every read and write, including every AI score and the proof page itself, goes through server routes that first check who is signed in. Row level security stays on with no policies and no grants, as a second lock. Nobody can edit their own review, or read the surprise question before opening it. Each proof carries a verification code of its contents (signed with a server-only key when `PROOF_SIGNING_SECRET` is set), and the public page recomputes it on every visit to show the record is unchanged. Owners can unpublish their proof page at any time.

**Honest work signals, no proctoring.** There is no camera and no screen recording. The surprise question is timed on the server and graded on whether it explains the candidate's own work: a failed answer caps that task at 50, and the proof page shows how many were explained. Time on task and typed versus pasted text are shown as plain facts.

**Fair scoring rules, in code.** The AI proposes scores, but the rules that matter are enforced in code and covered by tests: an answer to the wrong task is capped at 15, a one-line "revision" cannot replace a full answer, the best attempt counts, and skill levels on the proof page are computed from task scores.

**Platform limits handled.**

- Amplify server functions have a 60-second limit, so the week is planned once and written one day at a time, and manager chat replies are streamed.
- Amplify's managed firewall rejects request bodies that contain a parent-folder path (`../`), which is common in code hand-ins and cannot be tuned on the free plan. The app checks for it in the browser and tells the candidate which line to change, or to attach a screenshot or PDF of the code.
- A free backend pauses after 7 idle days, so a scheduled GitHub Actions job (`.github/workflows/keep-awake.yml`) opens the site once a day, including a page that reads the database.

```
migrations/                 SQL schema and row level security
src/app/api/simulations     read the ad, plan the week, write each day, finish
src/app/api/tasks           hand in work for review, chat with the manager
src/app/api/submissions     the surprise follow-up question
src/app/api/jobs, join      hiring mode: set up a job, join it as a candidate
src/app/sim/[id]            the simulated workplace
src/app/proof/[slug]        public proof-of-work page
src/app/hire                employer pages: jobs, set-up, ranked candidates
src/app/j/[slug]            the page a candidate opens from an employer's link
src/lib/server/prompts.ts   manager, reviewer and planner prompts
src/lib/schemas.ts          shapes and scoring rules checked in code
tests/                      unit tests for the scoring rules
```

## Run it locally

Requirements: Node.js 22.12+, AWS CLI 2.43+, Docker running, and an AWS account with Amazon Bedrock access.

```bash
git clone https://github.com/ISMAIL-OYELEKE/proofshift.git
cd proofshift
npm install
aws amplifygen3 local init --type fullstack
aws amplifygen3 local run
```

`local init` writes `amplify.jsonc` if it is missing, and `local run` starts Postgres, sign-in and the app.

For the AI locally, sign in with `aws login` and set the model and region:

```bash
export BEDROCK_REGION=eu-west-1
export AI_MODEL_ID=eu.amazon.nova-pro-v1:0
```

To try the whole flow without any AI cost, set `AI_MOCK=1` in `.env.local`. The app then uses canned answers and shows a yellow test banner.

Run the tests for the scoring rules:

```bash
npm test
```

### Settings

All are optional environment variables.

| Name | Default | What it does |
| --- | --- | --- |
| `AI_MODEL_ID` | `eu.amazon.nova-pro-v1:0` | The Bedrock model used for every AI call |
| `BEDROCK_REGION` | the AWS region | Region for Bedrock calls |
| `SIMULATIONS_PER_DAY` | 3 | New weeks one person can start in a day |
| `SIMULATIONS_PER_DAY_EVERYONE` | 60 | New weeks across the whole app in a day |
| `JOBS_PER_DAY` | 3 | Jobs one employer can set up in a day |
| `CANDIDATES_PER_JOB` | 30 | Candidates who can start one job |
| `PROOF_SIGNING_SECRET` | none | Signs verification codes with a server-only key |
| `SITE_URL` | the preview address | Address used in page previews and links |

## Deploy

```bash
aws amplifygen3 deploy
aws amplifygen3 integration connect bedrock --name ai --env preview --env production
aws amplifygen3 deploy --env production
```

The first command deploys a preview, the second connects Amazon Bedrock, and the third deploys production. Deploys and backend changes for this project were run through the Amplify skill of the AWS Agent Toolkit.

## Running cost

Amplify's Basic plan is $0 and pauses instead of billing. The only cost is Amazon Bedrock: roughly $0.10 per full simulated week on Amazon Nova Pro. Each person can start 3 simulations a day and the whole app is capped at 60 new weeks a day, which caps spend at about $6 a day in the worst case.

## Roadmap

- Let employers edit the tasks and set a deadline.
- Email candidates from inside the app.
- A timed live interview step for the top candidates.
- Move hand-in files from the database to object storage.

## License

MIT
