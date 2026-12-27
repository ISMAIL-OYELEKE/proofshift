"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Spinner } from "../ui";

export function FinishWeek({ simulationId, defaultName }: { simulationId: string; defaultName: string }) {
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
      router.push(`/proof/${body.slug}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <Card className="bg-brand-50 ring-brand-500">
      <p className="font-semibold">You finished all five days.</p>
      <p className="mt-1 text-sm text-slate-600">Get your performance review and publish your proof page. This locks the week.</p>
      <label className="mt-4 block text-sm font-medium">
        Name to show on your proof
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus:border-brand-600 focus:outline-none"
        />
      </label>
      {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <Button onClick={finish} disabled={busy || name.trim().length < 2} className="mt-4">
        {busy ? (
          <>
            <Spinner /> Writing your review…
          </>
        ) : (
          "Finish week and get my proof"
        )}
      </Button>
    </Card>
  );
}
