import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { Workspace } from "@/components/workspace/workspace";
import { requireUser } from "@/lib/server/auth";
import { getBundle } from "@/lib/server/data";

export const metadata: Metadata = { title: "Your week", description: "Your tasks, reviews and manager for this simulated first week." };

export default async function SimulationPage({ params }: PageProps<"/sim/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const bundle = await getBundle(user.id, id);
  if (!bundle) notFound();
  // Follow-up questions are a surprise: the browser only gets the text once the
  // candidate opens the question and the server has started its timer.
  // The follow-up grade is for the proof page only, never sent to the browser here.
  const submissions = bundle.submissions.map((s) => {
    const hidden = { ...s, followup_grade: null, followup_note: null };
    return s.review?.followUpQuestion && !s.followup_started_at ? { ...hidden, review: { ...s.review, followUpQuestion: "pending" } } : hidden;
  });

  return (
    <>
      <SiteHeader />
      <Workspace bundle={{ ...bundle, sim: { ...bundle.sim, role: { ...bundle.sim.role, weekPlan: undefined } }, submissions }} defaultName={user.name ?? ""} />
    </>
  );
}
