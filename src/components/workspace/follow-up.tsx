"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FOLLOWUP_MAX_CHARS, FOLLOWUP_SECONDS } from "@/lib/followup";
import { apiError } from "@/lib/host-filter";
import { Button, Spinner } from "../ui";

async function call(submissionId: string, body: unknown) {
  const res = await fetch(`/api/submissions/${submissionId}/followup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await apiError(res, "Something went wrong."));
  return res.json();
}

/**
 * The manager's surprise question about the candidate's own answer. The
 * question appears only when they open it, the server times the answer, and
 * pasting is turned off, so the answer shows they understand their work.
 */
export function FollowUp({
  submissionId,
  managerName,
  question: initialQuestion,
  startedAt: initialStartedAt,
  answer,
  seconds,
  closed,
}: {
  submissionId: string;
  managerName: string;
  question: string;
  startedAt: string | null;
  answer: string | null;
  seconds: number | null;
  closed: boolean;
}) {
  const router = useRouter();
  const first = managerName.split(" ")[0];
  const [question, setQuestion] = useState(initialStartedAt ? initialQuestion : "");
  const [startedAt, setStartedAt] = useState(initialStartedAt);
  const [text, setText] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(false);

  const left = startedAt ? Math.max(0, FOLLOWUP_SECONDS - Math.floor((now - new Date(startedAt).getTime()) / 1000)) : FOLLOWUP_SECONDS;

  async function send() {
    if (sent.current) return;
    sent.current = true;
    setBusy(true);
    setError(null);
    try {
      await call(submissionId, { action: "answer", answer: text });
      router.refresh();
    } catch (e) {
      sent.current = false;
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });

  // Tick the countdown; when time is up, send whatever has been typed.
  useEffect(() => {
    if (!startedAt || answer != null) return;
    const deadline = new Date(startedAt).getTime() + FOLLOWUP_SECONDS * 1000;
    const t = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= deadline) {
        clearInterval(t);
        void sendRef.current();
      }
    }, 500);
    return () => clearInterval(t);
  }, [startedAt, answer]);

  async function open() {
    setBusy(true);
    setError(null);
    try {
      const data = await call(submissionId, { action: "start" });
      setQuestion(data.question);
      setStartedAt(data.startedAt);
      setNow(Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (answer != null) {
    return (
      <div className="mt-4 rounded-2xl bg-paper p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Follow-up from {first}</p>
        <p className="mt-1 text-sm font-medium">{initialQuestion}</p>
        <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{answer}</p>
        <p className="mt-1 text-xs text-slate-500">{answer === "(no answer)" ? `No answer within the ${FOLLOWUP_SECONDS} seconds` : `Answered in ${seconds}s, typed without pasting`}</p>
      </div>
    );
  }
  if (closed) return null;

  if (!startedAt) {
    return (
      <div id="follow-up" className="pop mt-4 scroll-mt-32 rounded-3xl bg-ink p-5 text-white">
        <p className="font-display text-lg font-bold">{first} has one quick question about your answer</p>
        <p className="mt-1 text-sm text-white/70">
          You&apos;ll have {FOLLOWUP_SECONDS} seconds to reply in your own words, and pasting is turned off. Your answer counts: it shows employers you understand your own work, and it appears on your proof page with the question. If you are not sure, say what you do know.
        </p>
        {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
        <Button onClick={open} disabled={busy} className="mt-3">
          {busy ? (
            <>
              <Spinner /> Getting your question…
            </>
          ) : (
            "Show the question"
          )}
        </Button>
      </div>
    );
  }

  return (
    <div id="follow-up" className="mt-4 scroll-mt-32 overflow-hidden rounded-3xl bg-ink p-5 text-white">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/60">{first} asks</p>
        <span className={left <= 15 ? "rounded-lg bg-rose-500 px-3 py-1 text-sm font-bold tabular-nums text-white" : "pulse-ring rounded-lg bg-lime px-3 py-1 text-sm font-bold tabular-nums text-ink"}>{left}s</span>
      </div>
      <div className="mt-3 h-1 rounded-full bg-white/10" aria-hidden>
        <div className={left <= 15 ? "h-1 rounded-full bg-rose-500 transition-[width] duration-500 ease-linear" : "h-1 rounded-full bg-lime transition-[width] duration-500 ease-linear"} style={{ width: `${(left / FOLLOWUP_SECONDS) * 100}%` }} />
      </div>
      <p className="font-display mt-4 text-xl font-bold leading-snug">{question}</p>
      <textarea
        autoFocus
        value={text}
        maxLength={FOLLOWUP_MAX_CHARS}
        onChange={(e) => setText(e.target.value)}
        onPaste={(e) => e.preventDefault()}
        onDrop={(e) => e.preventDefault()}
        rows={4}
        placeholder="Type your answer…"
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && text.trim() && !busy) void send();
        }}
        className="field mt-3 text-sm text-ink"
      />
      {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
      <div className="mt-3 flex justify-end">
        <Button onClick={send} disabled={busy || !text.trim()}>
          {busy ? (
            <>
              <Spinner /> Sending…
            </>
          ) : (
            "Send answer"
          )}
        </Button>
      </div>
    </div>
  );
}
