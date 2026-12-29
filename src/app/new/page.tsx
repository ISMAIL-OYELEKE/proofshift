import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { NewSimulationForm } from "@/components/new-simulation-form";
import { requireUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "New simulation", description: "Paste a job ad or type a role to start a new simulated first week." };

export default async function NewPage() {
  await requireUser();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[96rem] flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:grid lg:grid-cols-[1fr_1.5fr] lg:items-start lg:gap-14 lg:px-10">
        <div className="lg:sticky lg:top-28">
          <p className="rise text-xs font-semibold uppercase tracking-widest text-slate-500">New week</p>
          <h1 className="rise font-display mt-3 text-4xl font-bold leading-[1.02] sm:text-5xl">Start a new first week</h1>
          <p className="rise mt-3 max-w-2xl text-slate-600">Paste a job ad, or just type the role you want. We&apos;ll build the company, your manager, your team and five days of real work from it.</p>
        </div>
        <div className="lg:-mt-8">
          <NewSimulationForm />
        </div>
      </main>
    </>
  );
}
