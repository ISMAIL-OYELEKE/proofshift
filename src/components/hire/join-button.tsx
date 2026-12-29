"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowDot, Button, Spinner } from "../ui";

export function JoinButton({ slug, label }: { slug: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/join/${slug}`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
      router.push(`/sim/${body.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div>
      <Button onClick={join} disabled={busy} className="!px-5 !py-3 text-base">
        {busy ? <Spinner /> : null}
        {busy ? "Opening your tasks…" : label}
        {!busy && <ArrowDot />}
      </Button>
      {error && <p className="pop mt-3 rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
    </div>
  );
}
