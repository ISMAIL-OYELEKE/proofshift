"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, Card, Spinner, cx } from "../ui";

/**
 * Writes a job's tasks one day at a time, right after the job is set up, so
 * no candidate waits and the employer can read every task before sharing.
 */
export function PrepareTasks({ jobId, written, total }: { jobId: string; written: number; total: number }) {
  const router = useRouter();
  const [done, setDone] = useState(written);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      for (let n = done; n < total; ) {
        const res = await fetch(`/api/jobs/${jobId}/days`, { method: "POST" });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error ?? "Something went wrong.");
        n = body.written;
        setDone(n);
        router.refresh();
        if (body.done) break;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!started.current && written < total) {
      started.current = true;
      void run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (done >= total) return null;
  return (
    <Card className="pop !bg-lime !ring-lime-deep">
      <p className="font-display text-xl font-bold">{busy ? `Writing the tasks for Day ${Math.min(done + 1, total)} of ${total}…` : "The tasks are not all written yet"}</p>
      <p className="mt-1 text-sm text-ink/75">Each day takes up to a minute. You can share the link already: candidates start on Day 1.</p>
      <div className="mt-4 flex gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cx("h-1.5 flex-1 transition-colors duration-500", i < done ? "bg-ink" : "bg-ink/20")} />
        ))}
      </div>
      {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      {!busy && (
        <Button variant="dark" onClick={run} className="mt-4">
          Continue writing
        </Button>
      )}
      {busy && (
        <p className="mt-3 flex items-center gap-2 text-sm font-medium">
          <Spinner /> Please keep this page open.
        </p>
      )}
    </Card>
  );
}
