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
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        <div className="text-center">
          <p className="rise text-xs font-semibold uppercase tracking-widest text-slate-500">New job</p>
          <h1 className="rise font-display mt-2 text-3xl font-bold leading-[1.05] sm:text-4xl">Set up a job for candidates</h1>
          <p className="rise mx-auto mt-2 max-w-xl text-sm text-slate-600 sm:text-base">Paste your job ad. We build the workplace and the tasks from it and give you one link, so every candidate works the same tasks.</p>
        </div>
        <NewSimulationForm variant="employer" />
      </main>
    </>
  );
}
