"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Spinner } from "./ui";

/** Shown only to the owner of a proof page: take it down, or put it back up. */
export function PublishToggle({ slug, published }: { slug: string; published: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function set(next: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/proofs/${slug}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ published: next }) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-3 text-sm ${published ? "bg-white text-slate-600 ring-1 ring-slate-200" : "bg-amber-50 text-amber-900 ring-1 ring-amber-200"}`}>
      <p>
        {published
          ? "Only you see this bar. Your page is public: anyone with the link can view it."
          : "This page is unpublished. Only you can see it; the link shows \"not found\" to everyone else."}
        {error && <span className="ml-2 text-rose-700">{error}</span>}
      </p>
      <Button variant="secondary" onClick={() => set(!published)} disabled={busy} className="!py-1.5">
        {busy ? (
          <>
            <Spinner /> {published ? "Unpublishing…" : "Publishing…"}
          </>
        ) : published ? (
          "Unpublish"
        ) : (
          "Publish again"
        )}
      </Button>
    </div>
  );
}
