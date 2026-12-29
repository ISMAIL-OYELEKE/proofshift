import { HeroDemo } from "@/components/hero-demo";
import { Reveal } from "@/components/motion";
import { SiteHeader } from "@/components/site-header";
import { ArrowDot, ButtonLink, Logo, ScoreRing, Spinner } from "@/components/ui";
import { getUser } from "@/lib/server/auth";

const roles = [
  "Data analyst",
  "Customer success",
  "Backend developer",
  "Digital marketing",
  "Accountant",
  "HR assistant",
  "Product designer",
  "Cloud engineer",
  "Sales associate",
  "Content writer",
  "Operations officer",
  "QA tester",
];

const facts = [
  { figure: "5 days", label: "Onboarding, core work, a judgement call, pressure from a teammate and a final presentation." },
  { figure: "90 seconds", label: "To answer a surprise question about your own work, typed live with pasting off." },
  { figure: "₦0", label: "Free on a phone or a laptop. No interview, no connections, no unpaid internship." },
  { figure: "1 link", label: "All an employer needs to read your work, your scores and your reference." },
];

const steps = [
  { title: "Paste a real job ad", body: "Any role you want: data analyst, customer success, junior developer, marketing trainee. No ad? Type the role and we write one." },
  { title: "Work your first week", body: "A manager gives you real tasks for five days, with the data to do them. Type your answer or hand in files from the real tool: Excel, PDF, Word, screenshots, code." },
  { title: "Get honest reviews", body: "Every hand-in is scored against a rubric, with what worked and what to fix. Revise once and show how you take feedback." },
  { title: "Share the proof", body: "One public page with your actual work, scores per skill and a manager-style reference. Pass, and you also get a ready-to-copy CV entry, clearly labelled as a simulated job." },
];

const proofPoints = [
  ["Every hand-in, in full", "Text and original files, with the brief beside it."],
  ["Plain facts about how it was made", "Time on task, and typed versus pasted text."],
  ["Answers you could not prepare", "A failed surprise question caps that task at 50."],
  ["A code that shows nothing changed", "The page re-checks its own record on every visit."],
];

const eyebrow = "text-xs font-semibold uppercase tracking-[0.18em] text-slate-500";

export default async function Home({ searchParams }: PageProps<"/">) {
  // A link from a sign-in email (verify your email) lands here first and is sent on
  // by the sign-in client. Show a short waiting note for that moment, not the home page.
  if (Object.keys(await searchParams).some((k) => k.startsWith("amplifygen3_")))
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-16" aria-busy="true">
        <Logo />
        <p className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <Spinner /> Checking your link…
        </p>
      </main>
    );
  const user = await getUser();
  const start = user ? "/new" : "/signup";
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* ---------- Hero ---------- */}
        <section className="mx-auto grid max-w-[96rem] gap-10 px-4 pb-16 pt-12 sm:px-6 lg:px-10 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-12">
          <div className="rise">
            <p className={eyebrow}>For graduates told &ldquo;2 years experience required&rdquo;</p>
            <h1 className="font-display mt-5 text-5xl font-bold leading-[0.98] sm:text-6xl">
              Work the job
              <br />
              before you get it.
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-slate-600 sm:text-lg">
              ProofShift turns any job ad into a realistic first week at that company. Do the work, get honest reviews, and leave with proof an employer can check and an entry for your CV.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink href={start} className="!px-5 !py-3 text-base">
                Start your first week <ArrowDot />
              </ButtonLink>
              {!user && (
                <ButtonLink href="/login" variant="secondary" className="!px-5 !py-3 text-base">
                  I have an account
                </ButtonLink>
              )}
            </div>
            <p className="mt-5 text-sm text-slate-500">Free. About a minute to set up. Works on a phone.</p>
          </div>
          <div className="rise" style={{ animationDelay: "120ms" }}>
            <HeroDemo />
          </div>
        </section>

        {/* ---------- Roles ---------- */}
        <div className="overflow-hidden border-y border-slate-200 py-4" aria-hidden>
          <div className="marquee flex w-max gap-8 whitespace-nowrap text-sm font-medium text-slate-500">
            {[...roles, ...roles].map((r, i) => (
              <span key={i} className="flex items-center gap-8">
                {r} <span className="text-slate-300">/</span>
              </span>
            ))}
          </div>
        </div>

        {/* ---------- The week in numbers ---------- */}
        <section className="mx-auto max-w-[96rem] px-4 py-16 sm:px-6 lg:px-10 sm:py-20">
          <Reveal>
            <p className={eyebrow}>What it is</p>
            <h2 className="font-display mt-4 max-w-3xl text-3xl font-bold leading-[1.08] sm:text-5xl">A first week of real work, reviewed honestly and shown in public.</h2>
          </Reveal>
          <dl className="mt-12 grid border-t border-slate-300 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((f, i) => (
              <Reveal key={f.figure} delay={i * 60} className="border-b border-slate-300 py-6 sm:px-6 sm:first:pl-0 lg:border-b-0 lg:border-l lg:first:border-l-0">
                <dt className="font-display text-4xl font-bold">{f.figure}</dt>
                <dd className="mt-2 text-sm leading-6 text-slate-600">{f.label}</dd>
              </Reveal>
            ))}
          </dl>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how" className="scroll-mt-20 border-y border-slate-200 bg-white py-16 sm:py-20">
          <div className="mx-auto grid max-w-[96rem] gap-10 px-4 sm:px-6 lg:px-10 lg:grid-cols-[1fr_1.4fr]">
            <Reveal className="lg:sticky lg:top-24 lg:self-start">
              <p className={eyebrow}>How it works</p>
              <h2 className="font-display mt-4 text-3xl font-bold leading-[1.08] sm:text-5xl">From a job ad to evidence, in four steps.</h2>
              <p className="mt-4 max-w-md leading-7 text-slate-600">It feels like a real job because the tasks come from the ad itself: the company, the tools and the skills it asks for.</p>
              <ButtonLink href={start} variant="dark" className="mt-7">
                Try it free <ArrowDot />
              </ButtonLink>
            </Reveal>
            <ol className="border-t border-slate-300">
              {steps.map((s, i) => (
                <Reveal as="li" key={s.title} delay={i * 60} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-slate-300 py-6 sm:grid-cols-[5rem_1fr]">
                  <span className="font-mono text-sm text-slate-500">0{i + 1}</span>
                  <div>
                    <h3 className="font-display text-2xl font-bold">{s.title}</h3>
                    <p className="mt-2 max-w-xl leading-7 text-slate-600">{s.body}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- The proof ---------- */}
        <section id="proof" className="night scroll-mt-20 py-16 text-white sm:py-20">
          <div className="mx-auto grid max-w-[96rem] gap-12 px-4 sm:px-6 lg:px-10 lg:grid-cols-2 lg:items-center">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">The proof page</p>
              <h2 className="font-display mt-4 text-3xl font-bold leading-[1.08] sm:text-5xl">Proof an employer can open and check.</h2>
              <p className="mt-4 max-w-lg leading-7 text-white/70">One link shows what you actually handed in, how it scored, and how you answered when asked about it. Nothing to take on trust. Average 70 or more and the page also gives you a CV entry to copy, labelled as a simulated job, with the link beside it.</p>
              <dl className="mt-8 border-t border-white/15 text-sm">
                {proofPoints.map(([t, d]) => (
                  <div key={t} className="grid gap-1 border-b border-white/15 py-3.5 sm:grid-cols-[1fr_1.2fr] sm:gap-6">
                    <dt className="font-semibold">{t}</dt>
                    <dd className="text-white/65">{d}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
            <Reveal delay={100}>
              <div className="rounded-3xl bg-white p-5 text-ink sm:p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">Proof of work, simulated first week</p>
                <div className="mt-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-display text-2xl font-bold">Chidinma Okafor</p>
                    <p className="text-sm text-slate-600">Junior Data Analyst at Kudipay</p>
                  </div>
                  <ScoreRing score={86} size={80} stroke={7} label="avg" />
                </div>
                <dl className="mt-5 grid grid-cols-3 border-y border-slate-200 text-center">
                  {[
                    ["Strong", "rating"],
                    ["+22", "after feedback"],
                    ["11 of 12", "explained"],
                  ].map(([v, l]) => (
                    <div key={l} className="border-l border-slate-200 px-2 py-3 first:border-l-0">
                      <dd className="font-display text-lg font-bold">{v}</dd>
                      <dt className="text-[10px] uppercase tracking-wider text-slate-500">{l}</dt>
                    </div>
                  ))}
                </dl>
                <ul className="mt-2 divide-y divide-slate-200 text-sm">
                  {[
                    ["Find why refunds spiked", "88"],
                    ["Brief the product team", "92"],
                    ["Present the week", "85"],
                  ].map(([t, sc]) => (
                    <li key={t} className="flex items-center justify-between py-2.5">
                      <span className="font-medium">{t}</span>
                      <span className="font-mono text-xs text-slate-600">{sc}/100</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-slate-100 px-3 py-2 text-xs">
                  <span className="font-mono">D82A-BCBD-3707</span>
                  <span className="font-semibold">Verified, unchanged since issue</span>
                </p>
                <p className="mt-3 text-center text-[11px] text-slate-500">Example page with sample data</p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- Employers ---------- */}
        <section id="employers" className="scroll-mt-20 mx-auto max-w-[96rem] px-4 py-16 sm:px-6 lg:px-10 sm:py-20">
          <Reveal className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-start">
            <div>
              <p className={eyebrow}>For employers</p>
              <h2 className="font-display mt-4 text-3xl font-bold leading-[1.1] sm:text-4xl">Hire on what people can do, whatever years they could not get.</h2>
              <p className="mt-4 max-w-xl leading-7 text-slate-600">Hiring mode gives you one link for a role. Every applicant works the same tasks, over a full week or a short 2 days, and you get a ranked shortlist with the work to back it.</p>
              <ButtonLink href={user ? "/hire/new" : "/signup?as=employer"} variant="dark" className="mt-6">
                Set up a job <ArrowDot />
              </ButtonLink>
            </div>
            <ol className="border-t border-slate-300 text-sm">
              {["Paste your job ad and share one link", "Every applicant gets the same tasks", "Open a ranked list with their real work"].map((t, i) => (
                <li key={t} className="flex items-baseline gap-4 border-b border-slate-300 py-4 font-medium">
                  <span className="font-mono text-xs text-slate-500">0{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        {/* ---------- Why ---------- */}
        <section className="border-t border-slate-200">
          <Reveal className="mx-auto max-w-[96rem] px-4 py-16 sm:px-6 lg:px-10 sm:py-20">
            <p className={eyebrow}>Why this exists</p>
            <p className="font-display mt-5 max-w-4xl text-2xl font-medium leading-snug sm:text-4xl">
              Millions of graduates, in Nigeria and across Africa, can&apos;t get hired without experience and can&apos;t get experience without being hired.{" "}
              <span className="text-slate-500">ProofShift gives anyone with a phone and a job ad a way to practise the real work and prove it, for free.</span>
            </p>
          </Reveal>
        </section>

        {/* ---------- Call to action ---------- */}
        <section className="bg-lime">
          <Reveal className="mx-auto flex max-w-[96rem] flex-wrap items-end justify-between gap-8 px-4 py-14 sm:px-6 lg:px-10 sm:py-16">
            <div>
              <h2 className="font-display max-w-2xl text-4xl font-bold leading-[1.02] text-ink sm:text-6xl">Your first week starts in a minute.</h2>
              <p className="mt-4 max-w-md text-ink/75">Bring a job ad you care about. Leave with something to show for it.</p>
            </div>
            <ButtonLink href={start} variant="dark" className="!px-6 !py-3 text-base">
              Start free <ArrowDot />
            </ButtonLink>
          </Reveal>
        </section>
      </main>
      <footer className={`mx-auto flex w-full max-w-[96rem] flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-slate-500 sm:px-6 lg:px-10 ${user ? "" : "pb-24 sm:pb-8"}`}>
        <Logo className="text-base" />
        <p>Built on AWS Amplify. Made in Lagos.</p>
      </footer>
      {!user && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-300 bg-paper p-3 sm:hidden">
          <ButtonLink href="/signup" className="w-full !py-3 text-base">
            Start your first week <ArrowDot />
          </ButtonLink>
        </div>
      )}
    </>
  );
}
