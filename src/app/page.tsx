import { SiteHeader } from "@/components/site-header";
import { ButtonLink, Card } from "@/components/ui";

const steps = [
  { title: "Paste a real job ad", body: "Any role you're applying for: data analyst, customer success, junior developer, marketing assistant." },
  { title: "Work your first week", body: "An AI manager gives you real tasks for five days, answers your questions, and reviews every submission." },
  { title: "Get proof employers trust", body: "Finish with a public proof page: your actual work, scores per skill, and a manager-style reference." },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:pt-20">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">For graduates locked out by &ldquo;2 years experience required&rdquo;</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">Work the job before you get it. Show the proof.</h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">
            ProofShift turns any job ad into a realistic first week at that company. Do the work, get honest feedback, and walk away with
            verifiable evidence of what you can do.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/signup" className="px-6 py-3 text-base">
              Start your first week
            </ButtonLink>
            <ButtonLink href="/login" variant="secondary" className="px-6 py-3 text-base">
              I have an account
            </ButtonLink>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-20 sm:grid-cols-3">
          {steps.map((s, i) => (
            <Card key={s.title}>
              <div className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{i + 1}</div>
              <h2 className="mt-4 font-semibold">{s.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{s.body}</p>
            </Card>
          ))}
        </section>

        <section className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14">
            <h2 className="text-2xl font-bold tracking-tight">Why this exists</h2>
            <p className="mt-3 max-w-3xl text-slate-600">
              Millions of graduates, in Nigeria and across Africa, can&apos;t get hired without experience and can&apos;t get experience without being
              hired. Internships are scarce and unpaid. ProofShift gives anyone with a phone and a job ad a way to practise the real work and prove
              it, for free.
            </p>
          </div>
        </section>
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">ProofShift · built on AWS Amplify</footer>
    </>
  );
}
