"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "../ui";

/** The one link an employer sends to every candidate, with a copy button and the open or closed switch. */
export function ShareLink({ jobId, url, open }: { jobId: string; url: string; open: boolean }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    await fetch(`/api/jobs/${jobId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: open ? "closed" : "open" }) }).catch(() => null);
    router.refresh();
    setBusy(false);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input readOnly value={url} aria-label="Link for candidates" onFocus={(e) => e.currentTarget.select()} className="field min-w-0 flex-1 font-mono !text-sm" />
        <Button
          variant="dark"
          className="whitespace-nowrap"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Link copied" : "Copy link"}
        </Button>
      </div>
      <p className="mt-3 text-sm text-slate-600">
        {open ? "Open: anyone with this link can start." : "Closed: no new candidates can start. Those already in can finish."}{" "}
        <button type="button" onClick={toggle} disabled={busy} className="font-semibold text-brand-700 underline underline-offset-4 disabled:opacity-50">
          {busy ? (open ? "Closing…" : "Opening…") : open ? "Close to new candidates" : "Open again"}
        </button>
      </p>
    </div>
  );
}
