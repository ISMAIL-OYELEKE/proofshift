"use client";
import { countedAttempt } from "@/lib/growth";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { MessageRow, SubmissionRow, TaskRow } from "@/lib/server/data";
import { Badge, Button, Card, ScoreBadge, Spinner } from "../ui";
import { ManagerChat } from "./manager-chat";
import { ReviewView } from "./review-view";
import { looksLikeCsv, splitScenario } from "@/lib/task-data";
import { FileList, FilePicker, shrinkImage } from "./file-hand-in";
import { FollowUp } from "./follow-up";
import type { WorkSignals } from "@/lib/schemas";
import { apiError, filterHitMessage, findFilterHit } from "@/lib/host-filter";
import { MAX_FILES, MAX_TOTAL_BYTES, classifyFile, formatBytes, isGradable } from "@/lib/files";

const MAX_ATTEMPTS = 2;

export function TaskPanel({
  task,
  managerName,
  closed,
  submissions,
  messages,
  dayNumber,
  onSubmitted,
}: {
  task: TaskRow;
  managerName: string;
  closed: boolean;
  dayNumber: number;
  onSubmitted: () => void;
  submissions: SubmissionRow[];
  messages: MessageRow[];
}) {
  const router = useRouter();
  const latest = submissions.at(-1);
  const scenario = splitScenario(task.scenario);
  const draftKey = `proofshift:draft:${task.id}`;
  const [draft, setDraftState] = useState("");
  // Unsent work is kept in this browser per task, so switching tasks or
  // refreshing never loses it. Cleared only after a successful submit.
  useEffect(() => {
    const saved = window.localStorage.getItem(draftKey);
    // Read after mount so the server and first client render match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setDraftState(saved);
  }, [draftKey]);
  function setDraft(value: string) {
    setDraftState(value);
    if (value) window.localStorage.setItem(draftKey, value);
    else window.localStorage.removeItem(draftKey);
  }
  // Honest work signals: time on task and typed vs pasted characters, kept per
  // task in this browser and sent with the submission. Shown as plain facts.
  const signalsKey = `proofshift:signals:${task.id}`;
  const signals = useRef<WorkSignals>({ activeSeconds: 0, typedChars: 0, pastedChars: 0 });
  const pasting = useRef(false);
  const saveSignals = () => window.localStorage.setItem(signalsKey, JSON.stringify(signals.current));
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(signalsKey) ?? "null");
      if (saved) signals.current = { ...signals.current, ...saved };
    } catch {}
  }, [signalsKey]);
  const open = !closed && submissions.length < MAX_ATTEMPTS;
  useEffect(() => {
    if (!open) return;
    // Counted every second (so quick tasks still get a time) and saved every five.
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      signals.current.activeSeconds += 1;
      if (signals.current.activeSeconds % 5 === 0) saveSignals();
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, signalsKey]);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const totalBytes = files.reduce((n, f) => n + f.size, 0);
  const hasGradableFile = files.some((f) => isGradable(classifyFile(f.name, f.type).kind));
  const ready = (draft.trim().length >= 20 || hasGradableFile) && totalBytes <= MAX_TOTAL_BYTES;
  const canSubmit = !closed && submissions.length < MAX_ATTEMPTS;

  async function addFiles(picked: File[]) {
    const shrunk = await Promise.all(picked.map(shrinkImage));
    setFiles((current) => [...current, ...shrunk].slice(0, MAX_FILES));
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      // The host's firewall blocks "../" anywhere in a hand-in. Catch it here and say so.
      let hit = findFilterHit(draft, "Your answer");
      for (const f of files) {
        if (hit) break;
        if (classifyFile(f.name, f.type).kind === "text") hit = findFilterHit(await f.text(), f.name);
      }
      if (hit) throw new Error(filterHitMessage(hit));
      const form = new FormData();
      form.set("content", draft);
      form.set("activeSeconds", String(signals.current.activeSeconds));
      form.set("typedChars", String(signals.current.typedChars));
      form.set("pastedChars", String(signals.current.pastedChars));
      for (const f of files) form.append("files", f);
      const res = await fetch(`/api/tasks/${task.id}/submit`, { method: "POST", body: form });
      if (!res.ok) throw new Error(await apiError(res, "Something went wrong. Your work is still here: please try again."));
      setDraft("");
      setFiles([]);
      signals.current = { activeSeconds: 0, typedChars: 0, pastedChars: 0 };
      window.localStorage.removeItem(signalsKey);
      onSubmitted();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="sticky top-[4.5rem] z-10 -my-2 rounded-lg bg-paper px-4 py-2 ring-1 ring-slate-200">
        <p className="truncate text-sm text-slate-600">
          Day {dayNumber} · {closed ? "Looking back at" : open ? "Working on" : "Reviewed:"} <span className="font-semibold text-ink">{task.title}</span>
        </p>
      </div>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="font-display text-2xl font-bold leading-tight">{task.title}</h2>
          <div className="flex gap-2">
            {latest ? <ScoreBadge score={countedAttempt(submissions).counted?.score ?? latest.score} /> : <Badge>~{task.estimated_minutes} min</Badge>}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {task.skills.map((s) => (
            <Badge key={s} tone="green">
              {s}
            </Badge>
          ))}
        </div>
        <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-700">{scenario.text}</p>
        {scenario.data && (
          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Data and materials</p>
            {looksLikeCsv(scenario.data) ? (
              <CsvTable csv={scenario.data} />
            ) : (
              <pre className="mt-1 max-h-80 overflow-auto whitespace-pre-wrap rounded-2xl bg-ink p-4 font-mono text-xs leading-5 text-slate-100">{scenario.data}</pre>
            )}
          </div>
        )}
        <div className="mt-4 rounded-2xl bg-paper p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">What to hand in</p>
          <p className="mt-1 text-sm">{task.deliverable}</p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">A strong answer</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-700">
            {task.rubric.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </Card>

      {submissions.map((s) => (
        <Card key={s.id} className="pop">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">{s.attempt === 1 ? "Your submission" : `Revision ${s.attempt - 1}`}</p>
            <ScoreBadge score={s.score} />
          </div>
          {s.content && (
            <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-2xl bg-paper p-4 font-sans text-sm text-slate-700">{s.content}</pre>
          )}
          {s.files?.length > 0 && <FileList files={s.files} baseHref="/api/files" />}
          {s.review && <ReviewView review={s.review} managerName={managerName} />}
          {s.review?.followUpQuestion && (s.id === latest?.id || (s.followup_answer != null && s.review.followUpQuestion !== latest?.review?.followUpQuestion)) && (
            <FollowUp
              submissionId={s.id}
              managerName={managerName}
              question={s.review.followUpQuestion}
              startedAt={s.followup_started_at}
              answer={s.followup_answer}
              seconds={s.followup_seconds}
              closed={closed}
            />
          )}
        </Card>
      ))}

      {canSubmit && (
        <Card>
          <label htmlFor={`draft-${task.id}`} className="text-sm font-semibold">
            {latest ? `Revise and resubmit: ${task.title} (one revision allowed)` : `Your answer: ${task.title}`}
          </label>
          <textarea
            id={`draft-${task.id}`}
            value={draft}
            onChange={(e) => {
              const added = e.target.value.length - draft.length;
              if (added > 0 && !pasting.current) {
                signals.current.typedChars += added;
                saveSignals();
              }
              pasting.current = false;
              setDraft(e.target.value);
            }}
            onPaste={(e) => {
              // A pasted screenshot or file becomes an attachment, not text.
              if (e.clipboardData.files.length > 0) {
                e.preventDefault();
                void addFiles(Array.from(e.clipboardData.files));
                return;
              }
              pasting.current = true;
              signals.current.pastedChars += e.clipboardData.getData("text").length;
              saveSignals();
            }}
            rows={10}
            placeholder={latest ? "Hand in your full answer again with the feedback applied. It replaces your first answer, so a short note about what you changed is not enough…" : "Write your answer here, or attach your work below (drag it in or paste a screenshot) and add a short note…"}
            onKeyDown={(e) => {
              // Ctrl or Cmd + Enter hands the work in.
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && ready && !busy) {
                e.preventDefault();
                void submit();
              }
            }}
            className="field mt-2 font-mono text-sm"
          />
          <FilePicker
            files={files}
            onAdd={addFiles}
            onRemove={(i) => setFiles(files.filter((_, j) => j !== i))}
          />
          {error && <p className="pop mt-2 rounded-2xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {draft.length.toLocaleString()} characters
              {files.length > 0 && ` · ${files.length} file${files.length === 1 ? "" : "s"}, ${formatBytes(totalBytes)}`}
              <span className="hidden sm:inline">
                {" "}
                · <kbd className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">Ctrl</kbd> + <kbd className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">Enter</kbd> to submit
              </span>
            </span>
            <Button onClick={submit} disabled={busy || !ready}>
              {busy ? (
                <>
                  <Spinner /> {managerName.split(" ")[0]} is reviewing…
                </>
              ) : (
                "Submit for review"
              )}
            </Button>
          </div>
        </Card>
      )}

      {!closed && <ManagerChat taskId={task.id} managerName={managerName} initial={messages} disabled={closed} />}
    </div>
  );
}

function CsvTable({ csv }: { csv: string }) {
  const rows = csv
    .trim()
    .split("\n")
    .map((line) => line.split(",").map((c) => c.trim()));
  // A first row with numbers or dates in it is data, not column names.
  const headerless = rows[0].some((c) => /^[\d£$€₦#]|\d{2,}/.test(c));
  const head = headerless ? null : rows[0];
  const body = headerless ? rows : rows.slice(1);
  return (
    <div className="mt-1 max-h-80 overflow-auto rounded-2xl ring-1 ring-slate-200">
      <table className="w-full text-left text-xs">
        {head && (
          <thead className="sticky top-0 bg-slate-100">
            <tr>
              {head.map((h, i) => (
                <th key={i} className="px-3 py-2 font-semibold text-slate-700">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {body.map((r, i) => (
            <tr key={i} className={i > 0 || head ? "border-t border-slate-100" : undefined}>
              {r.map((c, j) => (
                <td key={j} className="px-3 py-1.5 font-mono text-slate-700">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
