"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Bundle } from "@/lib/server/data";
import { Badge, Button, ButtonLink, Card, ScoreBadge, Spinner, cx } from "../ui";
import { TaskPanel } from "./task-panel";
import { FinishWeek } from "./finish-week";
import { revisionGrowth } from "@/lib/growth";

async function post(url: string, body?: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
  return data;
}

export function Workspace({ bundle, defaultName }: { bundle: Bundle; defaultName: string }) {
  const router = useRouter();
  const { sim, days, tasks, submissions, messages, proof } = bundle;
  const role = sim.role;

  const latestScore = (taskId: string) => submissions.filter((s) => s.task_id === taskId).at(-1)?.score ?? null;
  const dayStats = days.map((d) => {
    const dayTasks = tasks.filter((t) => t.day_id === d.id);
    const scores = dayTasks.map((t) => latestScore(t.id)).filter((n): n is number => n != null);
    return {
      day: d,
      tasks: dayTasks,
      done: dayTasks.length > 0 && dayTasks.every((t) => t.status === "reviewed"),
      avg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    };
  });
  const lastDay = dayStats.at(-1);
  const followUpsPending = (dayTasks: { id: string }[]) =>
    dayTasks.some((t) => {
      const last = submissions.filter((s) => s.task_id === t.id).at(-1);
      return !!last?.review?.followUpQuestion && last.followup_answer == null;
    });
  const lastDayPending = lastDay ? followUpsPending(lastDay.tasks) : false;
  const waiting = (t: { id: string }) => followUpsPending([t]);
  const lastDayWaiting = lastDay ? lastDay.tasks.filter(waiting) : [];

  // null = follow the latest day, so a newly planned day opens by itself.
  const [dayNumber, setDayNumber] = useState<number | null>(null);
  const current = dayStats.find((d) => d.day.day_number === dayNumber) ?? lastDay;
  const firstOpen = current?.tasks.find((t) => t.status !== "reviewed") ?? current?.tasks[0];
  const [taskId, setTaskId] = useState<string | undefined>();
  const task = current?.tasks.find((t) => t.id === taskId) ?? firstOpen;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  // Opens the task and scrolls to its waiting follow-up question.
  function openFollowUp(id: string) {
    setTaskId(id);
    setTimeout(() => document.getElementById("follow-up")?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  }

  async function nextDay() {
    setBusy(true);
    setError(null);
    try {
      await post(`/api/simulations/${sim.id}/day`);
      setDayNumber(null);
      setTaskId(undefined);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  // Browser back can restore an old copy of this page (e.g. from before the
  // week was finished). Re-fetch so closed tasks never look open again.
  // The same happens inside the app: going back from the proof page shows the
  // copy kept from before the week was finished. So refresh once on arrival.
  useEffect(() => {
    router.refresh();
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) router.refresh();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [router]);

  // A brand-new simulation has no days yet: plan Day 1 straight away.
  useEffect(() => {
    if (days.length === 0 && !started.current) {
      started.current = true;
      void nextDay();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.length]);

  const growth = revisionGrowth(
    tasks.map((t) => {
      const all = submissions.filter((s) => s.task_id === t.id);
      return { revisedFrom: all.length > 1 ? (all[0].score ?? null) : null, score: all.at(-1)?.score ?? null };
    }),
  );

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            <Link href="/dashboard" className="hover:text-ink">
              My weeks
            </Link>{" "}
            / {role.companyName}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{role.jobTitle}</h1>
          <p className="text-sm text-slate-600">
            {role.companyName}
            {role.companyIsFictional ? " (simulated)" : ""} · {role.location} · Manager: {role.manager.name}, {role.manager.title}
          </p>
        </div>
        {growth && (
          <Card className="!p-4">
            <p className="text-xs font-medium text-slate-500">Growth after feedback</p>
            <p className="mt-1 text-lg font-bold">
              <span className={growth.gain >= 0 ? "text-brand-700" : "text-rose-600"}>
                {growth.gain >= 0 ? "+" : ""}
                {growth.gain} points
              </span>
            </p>
            <p className="text-xs text-slate-500">
              average on {growth.count} revised task{growth.count === 1 ? "" : "s"}
            </p>
          </Card>
        )}
      </div>

      <ol className="mt-6 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((n) => {
          const stat = dayStats.find((d) => d.day.day_number === n);
          const active = n === current?.day.day_number;
          return (
            <li key={n}>
              <button
                type="button"
                disabled={!stat}
                onClick={() => {
                  setDayNumber(n);
                  setTaskId(undefined);
                }}
                className={cx(
                  "w-full rounded-xl px-2 py-2.5 text-left ring-1 transition disabled:cursor-not-allowed disabled:opacity-50",
                  active ? "bg-ink text-white ring-ink" : "bg-white ring-slate-200 hover:ring-slate-400",
                )}
              >
                <span className="block text-xs font-medium opacity-70">Day {n}</span>
                <span className="block truncate text-sm font-semibold">{stat ? (stat.done ? "Done" : stat.day.focus) : "Locked"}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {!current ? (
        <Card className="mt-6 flex items-center gap-3">
          {error ? (
            <>
              <p className="text-sm text-rose-700">{error}</p>
              <Button onClick={nextDay} disabled={busy} variant="secondary">
                Try again
              </Button>
            </>
          ) : (
            <>
              <Spinner />
              <p className="text-sm text-slate-600">{role.manager.name} is preparing your first morning…</p>
            </>
          )}
        </Card>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="space-y-4">
            <Card>
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 font-semibold text-brand-700">
                  {role.manager.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <div>
                  <p className="text-sm font-semibold">{role.manager.name}</p>
                  <p className="text-xs text-slate-500">Day {current.day.day_number} · morning message</p>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{current.day.manager_brief}</p>
            </Card>

            <ul className="space-y-2">
              {current.tasks.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setTaskId(t.id)}
                    className={cx(
                      "w-full rounded-xl bg-white p-4 text-left ring-1 transition",
                      task?.id === t.id ? "ring-2 ring-brand-600" : "ring-slate-200 hover:ring-slate-400",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold">{t.title}</span>
                      {t.status === "reviewed" ? <ScoreBadge score={latestScore(t.id)} /> : <Badge>~{t.estimated_minutes} min</Badge>}
                    </div>
                    <span className="mt-1 block text-xs text-slate-500">{t.skills.join(" · ")}</span>
                    {sim.status === "active" && waiting(t) && (
                      <span className="mt-2 inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">Question waiting</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>

            {sim.status === "active" && lastDay?.done && lastDayPending && current.day.id === lastDay.day.id && (
              <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                <p>
                  {role.manager.name.split(" ")[0]} has a question waiting on {lastDayWaiting.length === 1 ? "this task" : "these tasks"}. Answer to {lastDay.day.day_number < 5 ? "start the next day" : "finish the week"}:
                </p>
                <ul className="mt-1 space-y-1">
                  {lastDayWaiting.map((t) => (
                    <li key={t.id}>
                      <button type="button" onClick={() => openFollowUp(t.id)} className="text-left font-semibold underline underline-offset-2 hover:text-amber-950">
                        {t.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {sim.status === "active" && lastDay?.done && !lastDayPending && lastDay.day.day_number < 5 && current.day.id === lastDay.day.id && (
              <Button onClick={nextDay} disabled={busy} className="w-full">
                {busy ? (
                  <>
                    <Spinner /> Planning Day {lastDay.day.day_number + 1}…
                  </>
                ) : (
                  `Start Day ${lastDay.day.day_number + 1}`
                )}
              </Button>
            )}
            {error && current && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
          </aside>

          <section className="min-w-0 space-y-6">
            {sim.status === "active" && lastDay?.done && !lastDayPending && lastDay.day.day_number === 5 && <FinishWeek simulationId={sim.id} defaultName={defaultName} />}
            {proof && (
              <Card className="bg-brand-50 ring-brand-500">
                <p className="font-semibold">{proof.published ? "Week complete. Your proof page is live." : "Week complete. Your proof page is unpublished."}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {proof.published ? "Share it with employers or add it to your CV and LinkedIn." : "Only you can see it. Open it to publish it again."}
                </p>
                <ButtonLink href={`/proof/${proof.slug}`} className="mt-3">
                  View proof page
                </ButtonLink>
              </Card>
            )}
            {task && (
              <TaskPanel
                key={task.id}
                task={task}
                managerName={role.manager.name}
                closed={sim.status === "completed"}
                dayNumber={current.day.day_number}
                onSubmitted={() => setTaskId(task.id)}
                submissions={submissions.filter((s) => s.task_id === task.id)}
                messages={messages.filter((m) => m.task_id === task.id)}
              />
            )}
          </section>
        </div>
      )}
    </main>
  );
}
