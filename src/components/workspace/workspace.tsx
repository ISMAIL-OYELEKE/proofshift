"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Bundle } from "@/lib/server/data";
import { Badge, Button, ButtonLink, Card, ScoreBadge, Spinner, cx } from "../ui";
import { TaskPanel } from "./task-panel";
import { FinishWeek } from "./finish-week";
import { countedAttempt, revisionGrowth } from "@/lib/growth";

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
  const totalDays = sim.total_days ?? 5;
  const dayNumbers = Array.from({ length: totalDays }, (_, i) => i + 1);

  const latestScore = (taskId: string) => countedAttempt(submissions.filter((s) => s.task_id === taskId)).counted?.score ?? null;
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
      const { counted, revisedFrom } = countedAttempt(all);
      return { revisedFrom, score: counted?.score ?? null };
    }),
  );

  return (
    <main className="mx-auto w-full max-w-[96rem] flex-1 px-3 pb-16 pt-4 sm:px-4 lg:px-10">
      <section className="night rise relative isolate overflow-hidden rounded-4xl p-5 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-white/55">
              <Link href="/dashboard?stay=1" className="hover:text-white">
                My weeks
              </Link>{" "}
              / {role.companyName}
              {sim.job_id ? " / work sample for an employer" : ""}
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold leading-[1.05] sm:text-5xl">{role.jobTitle}</h1>
            <p className="mt-2 text-sm text-white/70">
              {role.companyName}
              {role.companyIsFictional ? " (simulated)" : ""} · {role.location} · Manager: {role.manager.name}, {role.manager.title}
            </p>
          </div>
          {growth && (
            <div className="pop rounded-3xl bg-lime px-5 py-4 text-ink">
              <p className="text-xs font-medium text-ink/70">Growth after feedback</p>
              <p className="font-display mt-0.5 text-2xl font-bold">
                <span className={growth.gain >= 0 ? "" : "text-rose-700"}>
                  {growth.gain >= 0 ? "+" : ""}
                  {growth.gain} points
                </span>
              </p>
              <p className="text-xs text-ink/70">
                average on {growth.count} revised task{growth.count === 1 ? "" : "s"}
              </p>
            </div>
          )}
        </div>

        <ol className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:grid sm:overflow-visible sm:px-0" style={{ gridTemplateColumns: `repeat(${totalDays}, minmax(0, 1fr))` }}>
          {dayNumbers.map((n) => {
            const stat = dayStats.find((d) => d.day.day_number === n);
            const active = n === current?.day.day_number;
            return (
              <li key={n} className="min-w-[8.5rem] flex-1 sm:min-w-0">
                <button
                  type="button"
                  disabled={!stat}
                  onClick={() => {
                    setDayNumber(n);
                    setTaskId(undefined);
                  }}
                  className={cx(
                    "w-full rounded-2xl px-2 py-2.5 text-left ring-1 transition disabled:cursor-not-allowed sm:rounded-3xl sm:px-4 sm:py-3",
                    active ? "bg-white text-ink ring-white" : stat ? "bg-white/8 ring-white/15 hover:bg-white/15" : "bg-transparent text-white/35 ring-white/10",
                  )}
                >
                  <span className="flex items-center justify-between gap-1 text-xs font-medium opacity-70">
                    Day {n}
                    {stat?.done && (
                      <span className={cx("grid size-4 place-items-center rounded-full", active ? "bg-ink text-lime" : "bg-lime text-ink")}>
                        <svg viewBox="0 0 20 20" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M4 10.5l4 4 8-9" />
                        </svg>
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-sm font-semibold">{stat ? (stat.done ? "Done" : stat.day.focus) : "Locked"}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {!current ? (
        <Card className="mt-4 flex items-center gap-3">
          {error ? (
            <>
              <p className="text-sm text-rose-700">{error}</p>
              <Button onClick={nextDay} disabled={busy} variant="secondary">
                {busy ? "Trying again…" : "Try again"}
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
        <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr] lg:gap-6">
          <aside className="rise space-y-4 lg:sticky lg:top-20 lg:self-start">
            <Card>
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-lime">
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
                      "w-full rounded-3xl bg-white p-4 text-left ring-1 transition",
                      task?.id === t.id ? "ring-2 ring-ink" : "ring-slate-200 hover:ring-slate-400",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold">{t.title}</span>
                      {t.status === "reviewed" ? <ScoreBadge score={latestScore(t.id)} /> : <Badge>~{t.estimated_minutes} min</Badge>}
                    </div>
                    <span className="mt-1 block text-xs text-slate-500">{t.skills.join(" · ")}</span>
                    {sim.status === "active" && waiting(t) && (
                      <span className="mt-2 inline-flex items-center rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">Question waiting</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>

            {sim.status === "active" && lastDay?.done && lastDayPending && current.day.id === lastDay.day.id && (
              <div className="pop rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
                <p>
                  {role.manager.name.split(" ")[0]} has a question waiting on {lastDayWaiting.length === 1 ? "this task" : "these tasks"}. Answer to {lastDay.day.day_number < totalDays ? "start the next day" : "finish"}:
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
            {sim.status === "active" && lastDay?.done && !lastDayPending && lastDay.day.day_number < totalDays && current.day.id === lastDay.day.id && (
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
            {error && current && <p className="pop rounded-2xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
          </aside>

          <section className="min-w-0 space-y-6">
            {sim.status === "active" && lastDay?.done && !lastDayPending && lastDay.day.day_number >= totalDays && <FinishWeek simulationId={sim.id} defaultName={defaultName} totalDays={totalDays} forEmployer={!!sim.job_id} />}
            {proof && (
              <Card className="!bg-lime !ring-lime-deep">
                <p className="font-display text-xl font-bold">{proof.published ? "Week complete. Your proof page is live." : "Week complete. Your proof page is unpublished."}</p>
                <p className="mt-1 text-sm text-ink/75">
                  {proof.published ? "Share it with employers or add it to your CV and LinkedIn." : "Only you can see it. Open it to publish it again."}
                </p>
                <ButtonLink href={`/proof/${proof.slug}`} variant="dark" className="mt-4">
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
