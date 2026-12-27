import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { NewSimulationForm } from "@/components/new-simulation-form";
import { requireUser } from "@/lib/server/auth";

export const metadata: Metadata = { title: "New simulation" };

export default async function NewPage() {
  await requireUser();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <h1 className="text-2xl font-bold tracking-tight">Start a new first week</h1>
        <p className="mt-1 text-slate-600">Paste a job ad, or just type the role you want. We&apos;ll build the company, your manager, your team and five days of real work from it.</p>
        <NewSimulationForm />
      </main>
    </>
  );
}
