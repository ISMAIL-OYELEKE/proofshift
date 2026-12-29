"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Spinner } from "../ui";

export function FinishWeek({ simulationId, defaultName, totalDays = 5, forEmployer = false }: { simulationId: string; defaultName: string; totalDays?: number; forEmployer?: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function finish() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/simulations/${simulationId}/finish`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ candidateName: name }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
      router.push(`/proof/${body.slug}?new=1`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <Card className="pop !bg-lime !ring-lime-deep">
      <p className="font-display text-2xl font-bold">{totalDays === 5 ? "You finished all five days." : `You finished all ${totalDays} days.`}</p>
      <p className="mt-1 text-sm text-ink/75">{forEmployer ? "Get your performance review and send your result to the employer. This locks your work." : "Get your performance review and publish your proof page. This locks the week."}</p>
      <label className="mt-4 block text-sm font-medium">
        Name to show on your proof
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="field mt-1.5"
        />
      </label>
      {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <Button variant="dark" onClick={finish} disabled={busy || name.trim().length < 2} className="mt-4">
        {busy ? (
          <>
            <Spinner /> Writing your review…
          </>
        ) : (
          forEmployer ? "Finish and send to the employer" : "Finish week and get my proof"
        )}
      </Button>
    </Card>
  );
}
