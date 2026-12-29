# ProofShift

**Work the job before you get it. Show the proof.**

ProofShift turns any job ad into a realistic, AI-simulated first week at that company. A graduate pastes a real job ad (or just types the role they want), works five days of tasks set by an AI manager, gets a scored review on every submission, and finishes with a public, verifiable proof-of-work page they can put on their CV and LinkedIn.

Built for the AWS **Amplify Your Ideas** hackathon · category: `#social-good`

## The problem

Graduate unemployment in Nigeria is brutal, and "2 years of experience required" locks new graduates out of entry-level jobs. Internships are scarce, often unpaid, and depend on who you know. Employers can't tell from a CV whether someone can actually do the work.

ProofShift gives anyone with a phone and a job ad a way to practise the real work of a role and prove it, for free.

## How it works

1. **Paste a job ad** or type a target role ("junior data analyst at a Lagos fintech"). The app builds the company, a manager persona, teammates, tools and the skills the ad asks for.
2. **Work Day 1 to Day 5.** Each morning the manager sends a brief with 2 to 3 tasks tied to the role's skills: emails to customers, SQL queries, campaign briefs, bug fixes, analyses.
3. **Ask your manager.** A chat per task, in character, that clarifies but never does the work for you.
4. **Get reviewed.** Every submission gets a score out of 100, per-skill scores, what worked, what to improve, and one revision.
5. **Earn your proof.** After Day 5 you get a performance review, skill levels with evidence, a reference-style paragraph, and a public proof page with your actual work and a verification code. If your average is 70 or more you also get a ready-to-copy CV entry: bullet points in the "accomplished X, as measured by Y, by doing Z" form, written only from work you handed in, labelled as a simulated job and carrying the proof link.

### Hiring mode

An employer picks "I am hiring" at sign-up, pastes a job ad and chooses a full week (5 days) or a short version (2 days). ProofShift writes the tasks once and gives the employer one link. Every candidate who opens the link works exactly the same tasks, and the employer sees a ranked list: score, how many surprise questions each candidate could explain, and a link to the work behind every score.

Growth is measured on revisions (the same task before and after the manager's feedback) and shown on the proof page, so improvement is measurable.

## Architecture

| Part | Technology |
| --- | --- |
| Frontend and server routes | Next.js 16 (App Router, TypeScript, Tailwind CSS) |
| Hosting | AWS Amplify (Gen 3) on the free Basic plan, CDN + managed HTTPS |
| Sign-in | Amplify managed sign-in, email and password |
| Database | Amplify managed PostgreSQL + Data API, row level security |
| AI | Amazon Bedrock (Amazon Nova Pro) through an Amplify integration, Vercel AI SDK |

**Trust model.** The browser never reads or writes the database directly: every read and write, including every AI score and the proof page itself, goes through server routes that first check who is signed in. Row level security stays on as a second lock. Nobody can edit their own review, or read the surprise follow-up question before opening it. Each proof carries a verification code of its contents (signed with a server-only key when `PROOF_SIGNING_SECRET` is set), and the public page recomputes it to show whether the record is unchanged. Owners can unpublish their proof page at any time.

**Honest work signals, no proctoring.** After each review the manager asks one surprise question about the candidate's own answer, timed on the server with pasting turned off. The answer is graded on whether it explains their work: a failed answer caps that task at 50, and the proof page shows how many they could explain. Time on task and typed versus pasted text are shown as plain facts.

**Platform limits handled.** Amplify server functions have a 60-second limit, so the week is generated one day at a time and manager chat replies are streamed. Amplify's managed firewall rejects request bodies that contain a parent-folder path (`../`), which is common in code hand-ins and cannot be tuned on the free plan, so the app checks for it in the browser and tells the candidate which line to change, or to attach a screenshot or PDF of the code instead.

```
migrations/                      SQL schema, grants and RLS policies
src/app/api/simulations          read the ad, plan each day, finish the week
src/app/api/tasks/[id]           submit work for review, chat with the manager
src/app/sim/[id]                 the simulated workplace
src/app/proof/[slug]             public proof-of-work page
src/lib/server/prompts.ts        manager, reviewer and planner prompts
```

## Run it locally

Requirements: Node.js 22.12+, AWS CLI 2.43+, Docker running, an AWS account with Amazon Bedrock access.

```bash
git clone https://github.com/ISMAIL-OYELEKE/proofshift.git
cd proofshift
npm install
aws amplifygen3 local init --type fullstack   # writes amplify.jsonc if missing
aws amplifygen3 local run                      # starts Postgres, sign-in and the app
```

For the AI locally, sign in with `aws login` and set the model and region:

```bash
export BEDROCK_REGION=eu-west-1
export AI_MODEL_ID=eu.amazon.nova-pro-v1:0
```

Run the tests for the scoring rules with `npm test`.

## Deploy

```bash
aws amplifygen3 deploy                                   # preview
aws amplifygen3 integration connect bedrock --name ai --env preview --env production
aws amplifygen3 deploy --env production                  # production
```

## Running cost

Amplify's Basic plan is $0 and pauses instead of billing. The only cost is Amazon Bedrock: roughly $0.10 per full simulated week on Amazon Nova Pro. Each user can start 3 simulations a day, and the whole app is capped at 60 new weeks a day (`SIMULATIONS_PER_DAY_EVERYONE`), which caps spend.

## License

MIT
