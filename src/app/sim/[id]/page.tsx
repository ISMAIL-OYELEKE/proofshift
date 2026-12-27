import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { Workspace } from "@/components/workspace/workspace";
import { requireUser } from "@/lib/server/auth";
import { getBundle } from "@/lib/server/data";

export const metadata: Metadata = { title: "Your week" };

export default async function SimulationPage({ params }: PageProps<"/sim/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const bundle = await getBundle(user.id, id);
  if (!bundle) notFound();

  return (
    <>
      <SiteHeader />
      <Workspace bundle={bundle} defaultName={user.name ?? ""} />
    </>
  );
}
