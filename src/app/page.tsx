import { SiteHeader } from "@/components/site-header";
import { CountUp, Reveal } from "@/components/motion";
import { ArrowDot, ButtonLink, Logo, ScoreRing, cx } from "@/components/ui";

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

const steps = [
  { n: "01", title: "Paste a real job ad", body: "Any role you want: data analyst, customer success, junior developer, marketing trainee. No ad? Type the role and we write one." },
  { n: "02", title: "Work your first week", body: "A manager gives you real tasks for five days, with the data to do them. Type your answer or hand in files from the real tool." },
  { n: "03", title: "Get honest reviews", body: "Every hand-in is scored against a rubric, with what worked and what to fix. Revise once and show how you take feedback." },
  { n: "04", title: "Share the proof", body: "One public page with your actual work, scores per skill and a manager-style reference. Put the link on your CV." },
];

function HeroCard({ className, children, delay = 0 }: { className?: string; children: React.ReactNode; delay?: number }) {
  return (
    <div className={cx("floaty w-56 shrink-0 snap-center rounded-3xl p-4 text-left shadow-[0_30px_60px_-25px_rgb(6_30_80/0.55)] sm:w-60", className)} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <main className="flex-1">
        {/* ---------- Hero ---------- */}
        <div className="p-2 sm:p-3">
          <section className="sky relative isolate overflow-hidden rounded-4xl pb-10 pt-28 sm:pt-36">
            <div className="cloud left-[-10%] top-[38%] h-56 w-[38rem] opacity-80" />
            <div className="cloud right-[-12%] top-[30%] h-64 w-[34rem] opacity-70" style={{ animationDelay: "-12s" }} />
            <div className="cloud bottom-[-8%] left-[10%] h-72 w-[46rem] opacity-90" style={{ animationDelay: "-22s" }} />
            <div className="cloud bottom-[-12%] right-[-5%] h-72 w-[40rem] opacity-90" style={{ animationDelay: "-5s" }} />
            <SiteHeader tone="sky" />

            <div className="relative mx-auto max-w-4xl px-5 text-center">
              <p className="rise mx-auto inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-white ring-1 ring-white/30 backdrop-blur">
                <span className="size-1.5 rounded-full bg-lime" /> For graduates told &ldquo;2 years experience required&rdquo;
              </p>
              <h1 className="rise font-display mt-6 text-[2.7rem] font-bold leading-[0.95] text-white sm:text-7xl" style={{ animationDelay: "80ms" }}>
                Work the job
                <br />
                <span className="text-white/70">before you get it.</span>
              </h1>
              <p className="rise mx-auto mt-6 max-w-xl text-base text-white/90 sm:text-lg" style={{ animationDelay: "160ms" }}>
                ProofShift turns any job ad into a realistic first week at that company. Do the work, get honest reviews, and leave with proof an employer can check.
              </p>
              <div className="rise mt-8 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: "240ms" }}>
                <ButtonLink href="/login" variant="glass" className="!px-6 !py-3 text-xs uppercase tracking-widest">
                  I have an account
                </ButtonLink>
                <ButtonLink href="/signup" className="group !py-2.5 !pl-6 !pr-2.5 text-xs uppercase tracking-widest">
                  Start your first week <ArrowDot className="size-8" />
                </ButtonLink>
              </div>
            </div>

            {/* A week in five cards */}
            <div className="scroll-sink relative mt-14 [perspective:1600px]">
              <div className="flex snap-x gap-4 overflow-x-auto px-6 pb-8 pt-4 [scrollbar-width:none] lg:justify-center lg:overflow-visible">
                <HeroCard className="bg-white lg:[transform:rotateY(24deg)_translateY(28px)]" delay={0}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Day 2 · Task</p>
                  <p className="mt-1 text-sm font-semibold text-ink">Find why refunds spiked last week</p>
                  <div className="mt-3 space-y-1.5 font-mono text-[10px] text-slate-600">
                    {["date, channel, refunds", "14 Dec, app, 12", "15 Dec, app, 14", "16 Dec, web, 61"].map((r, i) => (
                      <div key={r} className={cx("rounded-md px-2 py-1", i === 3 ? "bg-lime-soft font-semibold text-ink" : "bg-slate-100")}>
                        {r}
                      </div>
                    ))}
                  </div>
                </HeroCard>
                <HeroCard className="bg-white lg:[transform:rotateY(12deg)_translateY(8px)]" delay={-1.5}>
                  <div className="flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">AO</span>
                    <div>
                      <p className="text-xs font-semibold text-ink">Adeola, your manager</p>
                      <p className="text-[10px] text-slate-500">replying now</p>
                    </div>
                  </div>
                  <p className="mt-3 rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-2 text-xs text-slate-700">Good catch on the 16th. What would you check before telling the client?</p>
                  <p className="ml-6 mt-2 rounded-2xl rounded-tr-sm bg-ink px-3 py-2 text-xs text-white">Whether the web release that day changed the refund button.</p>
                </HeroCard>
                <HeroCard className="bg-ink text-white" delay={-3}>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Surprise question</p>
                    <span className="pulse-ring rounded-full bg-lime px-2 py-0.5 text-[11px] font-bold text-ink">90s</span>
                  </div>
                  <p className="font-display mt-3 text-xl font-bold leading-tight">
                    Why did you choose <span className="text-lime">that</span> chart?
                  </p>
                  <p className="mt-3 text-xs text-white/60">Typed live, pasting off. It shows you understand your own work.</p>
                </HeroCard>
                <HeroCard className="bg-white lg:[transform:rotateY(-12deg)_translateY(8px)]" delay={-4.5}>
                  <div className="flex items-center gap-3">
                    <ScoreRing score={88} size={64} stroke={7} />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Review</p>
                      <p className="text-sm font-semibold text-ink">Meets expectations</p>
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    {[
                      ["SQL", 80],
                      ["Data storytelling", 100],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <p className="flex justify-between text-[10px] text-slate-600">
                          <span>{k}</span>
                          <span>{Number(v) / 20}/5</span>
                        </p>
                        <div className="mt-0.5 h-1.5 rounded-full bg-slate-100">
                          <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${v}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </HeroCard>
                <HeroCard className="bg-lime lg:[transform:rotateY(-24deg)_translateY(28px)]" delay={-6}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/60">Proof of work</p>
                  <p className="font-display mt-1 text-lg font-bold leading-tight text-ink">Junior Data Analyst</p>
                  <p className="text-xs text-ink/70">5 days · 12 tasks · Strong</p>
                  <div className="mt-3 flex items-center gap-2 rounded-2xl bg-ink px-3 py-2 text-white">
                    <svg viewBox="0 0 20 20" className="size-4 text-lime" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M4 10.5l4 4 8-9" />
                    </svg>
                    <span className="font-mono text-[11px]">D82A-BCBD-3707</span>
                  </div>
                </HeroCard>
              </div>
            </div>
          </section>
        </div>

        {/* ---------- Roles ---------- */}
        <div className="overflow-hidden py-7" aria-hidden>
          <div className="marquee flex w-max gap-10 whitespace-nowrap text-sm font-semibold uppercase tracking-widest text-slate-400">
            {[...roles, ...roles].map((r, i) => (
              <span key={i} className="flex items-center gap-10">
                {r} <span className="size-1.5 rounded-full bg-slate-300" />
              </span>
            ))}
          </div>
        </div>

        {/* ---------- About + bento ---------- */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-10">
          <Reveal className="text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">• What it is</p>
            <h2 className="font-display mx-auto mt-4 max-w-3xl text-4xl font-bold leading-[1.05] sm:text-5xl">
              A first week of real work,{" "}
              <span className="inline-grid size-10 translate-y-1.5 place-items-center rounded-full bg-brand-500 text-white sm:size-12">
                <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M4 5h12M4 10h12M4 15h7" />
                </svg>
              </span>{" "}
              reviewed honestly <span className="text-slate-400">and</span>{" "}
              <span className="inline-grid size-10 translate-y-1.5 place-items-center rounded-full bg-lime text-ink sm:size-12">
                <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M4 10.5l4 4 8-9" />
                </svg>
              </span>{" "}
              <span className="text-slate-400">proven in public</span>
            </h2>
          </Reveal>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            <Reveal className="sky lift relative min-h-64 overflow-hidden rounded-4xl p-6 text-white md:row-span-2">
              <div className="cloud bottom-[-20%] left-[-20%] h-56 w-[26rem] opacity-80" />
              <p className="relative text-xs font-semibold uppercase tracking-widest text-white/80">The week</p>
              <div className="relative mt-24 rounded-3xl bg-white p-5 text-ink md:mt-40">
                <p className="font-display text-5xl font-bold">
                  <CountUp to={5} /> days
                </p>
                <p className="mt-1 text-sm text-slate-600">Onboarding, core work, a judgement call, pressure from a teammate, and a final presentation.</p>
              </div>
            </Reveal>
            <Reveal delay={80} className="lift rounded-4xl bg-white p-6 ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-500">Hand in the way the job does</p>
              <p className="font-display mt-2 text-4xl font-bold">Any file</p>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {["Excel", "PDF", "Word", "Screenshots", "Code", "CSV", "Slides"].map((f) => (
                  <span key={f} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {f}
                  </span>
                ))}
              </div>
            </Reveal>
            <Reveal delay={160} className="lift rounded-4xl bg-lime p-6">
              <p className="text-xs font-medium text-ink/70">Cost to you</p>
              <p className="font-display mt-2 text-4xl font-bold">
                ₦<CountUp to={0} />
              </p>
              <p className="mt-6 text-sm text-ink/80">Free, on a phone or a laptop. No interview, no connections, no unpaid internship.</p>
            </Reveal>
            <Reveal delay={120} className="lift rounded-4xl bg-white p-6 ring-1 ring-slate-200">
              <p className="text-xs font-medium text-slate-500">Surprise question after each review</p>
              <p className="font-display mt-2 text-4xl font-bold">
                <CountUp to={90} /> seconds
              </p>
              <p className="mt-3 text-sm text-slate-600">&ldquo;Why did you do it this way?&rdquo; Typed live with pasting off, so the proof shows work you understand.</p>
            </Reveal>
            <Reveal delay={200} className="lift flex items-center justify-between rounded-4xl bg-ink p-6 text-white">
              <div>
                <p className="text-xs font-medium text-white/60">What an employer needs</p>
                <p className="mt-1 text-sm text-white/80">to see your work</p>
              </div>
              <p className="font-display text-4xl font-bold">
                <CountUp to={1} /> link
              </p>
            </Reveal>
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how" className="scroll-mt-24 bg-white py-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 lg:grid-cols-[1fr_1.4fr]">
            <Reveal className="lg:sticky lg:top-28 lg:self-start">
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">• How it works</p>
              <h2 className="font-display mt-4 text-4xl font-bold leading-[1.05] sm:text-5xl">From a job ad to evidence, in four steps.</h2>
              <p className="mt-4 max-w-md text-slate-600">It feels like a real job because the tasks come from the ad itself: the company, the tools and the skills it asks for.</p>
              <ButtonLink href="/signup" variant="dark" className="group mt-7 !py-2.5 !pl-6 !pr-2.5">
                Try it free <ArrowDot className="size-8 !bg-lime !text-ink" />
              </ButtonLink>
            </Reveal>
            <ol className="space-y-4">
              {steps.map((s, i) => (
                <Reveal as="li" key={s.n} delay={i * 70} className="lift group flex gap-5 rounded-4xl bg-paper p-6 ring-1 ring-slate-200/70 sm:p-7">
                  <span className="font-display text-4xl font-bold text-slate-300 transition-colors group-hover:text-brand-500">{s.n}</span>
                  <div>
                    <h3 className="font-display text-xl font-bold">{s.title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-slate-600">{s.body}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- The proof ---------- */}
        <div id="proof" className="scroll-mt-24 p-2 sm:p-3">
          <section className="night relative isolate overflow-hidden rounded-4xl px-4 py-20 text-white">
            <div className="grid-lines absolute inset-0 -z-10" />
            <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
              <Reveal>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/50">• The proof page</p>
                <h2 className="font-display mt-4 text-4xl font-bold leading-[1.05] sm:text-5xl">
                  Not a certificate. <span className="text-lime">The work itself.</span>
                </h2>
                <p className="mt-4 max-w-lg text-white/70">Employers open one link and read what you actually handed in, how it scored, and how you answered when asked about it. Nothing to take on trust.</p>
                <ul className="mt-8 space-y-3 text-sm">
                  {[
                    ["Every hand-in, in full", "Text and original files, with the brief beside it."],
                    ["Plain facts about how it was made", "Time on task, and typed versus pasted text."],
                    ["Answers you could not prepare", "A failed surprise question caps that task at 50."],
                    ["A code that proves nothing changed", "The page re-checks its own record on every visit."],
                  ].map(([t, d]) => (
                    <li key={t} className="flex gap-3">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-lime text-ink">
                        <svg viewBox="0 0 20 20" className="size-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M4 10.5l4 4 8-9" />
                        </svg>
                      </span>
                      <span>
                        <span className="font-semibold">{t}.</span> <span className="text-white/60">{d}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Reveal>
              <Reveal delay={120} className="relative">
                <div className="rounded-4xl bg-white p-5 text-ink shadow-2xl sm:p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-700">Proof of work · simulated first week</p>
                  <div className="mt-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-display text-2xl font-bold">Chidinma Okafor</p>
                      <p className="text-sm text-slate-600">Junior Data Analyst · Kudipay</p>
                    </div>
                    <ScoreRing score={86} size={84} label="avg" />
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                    {[
                      ["Strong", "rating"],
                      ["+22", "after feedback"],
                      ["11 of 12", "explained"],
                    ].map(([v, l]) => (
                      <div key={l} className="rounded-2xl bg-paper px-2 py-3">
                        <p className="font-display text-lg font-bold">{v}</p>
                        <p className="text-[10px] uppercase tracking-wider text-slate-500">{l}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 space-y-2">
                    {[
                      ["Find why refunds spiked", "88"],
                      ["Brief the product team", "92"],
                      ["Present the week", "85"],
                    ].map(([t, sc]) => (
                      <div key={t} className="flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm ring-1 ring-slate-200">
                        <span className="font-medium">{t}</span>
                        <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">{sc}/100</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-center text-[11px] text-slate-400">Example page with sample data</p>
                </div>
                <div className="floaty absolute -bottom-5 -left-3 flex items-center gap-2 rounded-full bg-lime px-4 py-2 text-sm font-semibold text-ink shadow-xl sm:-left-8">
                  <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M4 10.5l4 4 8-9" />
                  </svg>
                  Verified · unchanged since issue
                </div>
              </Reveal>
            </div>
          </section>
        </div>

        {/* ---------- Employers ---------- */}
        <section id="employers" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-20">
          <Reveal className="grid gap-8 rounded-4xl bg-white p-7 ring-1 ring-slate-200 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-ink px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white">
                <span className="size-1.5 rounded-full bg-lime" /> For employers · coming soon
              </p>
              <h2 className="font-display mt-5 text-3xl font-bold leading-tight sm:text-4xl">Hire on what people can do, not on years they could not get.</h2>
              <p className="mt-3 max-w-xl text-slate-600">Hiring mode gives you one link for a role. Every applicant works the same tasks, and you get a ranked shortlist with the work to back it.</p>
            </div>
            <ol className="space-y-2 text-sm">
              {["Paste your job ad and share one link", "Every applicant gets the same week", "Open a ranked list with their real work"].map((t, i) => (
                <li key={t} className="flex items-center gap-3 rounded-2xl bg-paper px-4 py-3 font-medium">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-500 text-xs font-bold text-white">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        {/* ---------- Why ---------- */}
        <section className="mx-auto max-w-4xl px-4 pb-20 text-center">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">• Why this exists</p>
            <p className="font-display mt-5 text-2xl font-medium leading-snug sm:text-3xl">
              Millions of graduates, in Nigeria and across Africa, can&apos;t get hired without experience and can&apos;t get experience without being hired.{" "}
              <span className="text-slate-400">ProofShift gives anyone with a phone and a job ad a way to practise the real work and prove it, for free.</span>
            </p>
          </Reveal>
        </section>

        {/* ---------- Call to action ---------- */}
        <div className="p-2 sm:p-3">
          <Reveal className="relative isolate overflow-hidden rounded-4xl bg-lime px-6 py-16 text-center sm:py-20">
            <h2 className="font-display mx-auto max-w-2xl text-4xl font-bold leading-[1.02] sm:text-6xl">Your first week starts in a minute.</h2>
            <p className="mx-auto mt-4 max-w-md text-ink/75">Bring a job ad you care about. Leave with something to show for it.</p>
            <ButtonLink href="/signup" variant="dark" className="group mt-8 !py-3 !pl-7 !pr-3 text-base">
              Start free <ArrowDot className="size-8 !bg-lime !text-ink" />
            </ButtonLink>
          </Reveal>
        </div>
      </main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-slate-500">
        <Logo className="text-base" />
        <p>Built on AWS Amplify · Made in Lagos</p>
      </footer>
    </>
  );
}
