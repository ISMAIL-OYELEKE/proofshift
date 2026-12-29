import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { NewSimulationForm } from "@/components/new-simulation-form";
import { requireUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "New job", description: "Turn a job ad into one link that gives every candidate the same real tasks." };

export default async function NewJobPage() {
  await requireUser();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:grid lg:grid-cols-[1fr_1.5fr] lg:items-start lg:gap-14 lg:px-10">
        <div className="lg:sticky lg:top-28">
          <p className="rise text-xs font-semibold uppercase tracking-widest text-slate-500">New job</p>
          <h1 className="rise font-display mt-3 text-4xl font-bold leading-[1.02] sm:text-5xl">Set up a job for candidates</h1>
          <p className="rise mt-3 max-w-2xl text-slate-600">Paste your job ad. We build the workplace and the tasks from it, and give you one link. Everyone who opens the link works the same tasks, so you compare like with like.</p>
        </div>
        <div className="lg:-mt-8">
          <NewSimulationForm variant="employer" />
        </div>
      </main>
    </>
  );
}
