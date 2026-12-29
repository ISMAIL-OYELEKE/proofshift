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
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        <div className="text-center">
          <p className="rise text-xs font-semibold uppercase tracking-widest text-slate-500">New week</p>
          <h1 className="rise font-display mt-2 text-3xl font-bold leading-[1.05] sm:text-4xl">Start a new first week</h1>
          <p className="rise mx-auto mt-2 max-w-xl text-sm text-slate-600 sm:text-base">Paste a job ad, or just type the role you want. We&apos;ll build the company, your manager, your team and five days of real work from it.</p>
        </div>
        <NewSimulationForm />
      </main>
    </>
  );
}
