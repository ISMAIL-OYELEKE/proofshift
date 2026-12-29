"use client";
import { useEffect, useState } from "react";
import { ScoreRing, cx } from "./ui";

const tabs = ["Task", "Surprise question", "Review"] as const;
type Tab = (typeof tabs)[number];

const rows = [
  ["14 Dec", "app", "12"],
  ["15 Dec", "app", "14"],
  ["16 Dec", "web", "61"],
  ["17 Dec", "web", "58"],
];

/**
 * A working sample of one task on the landing page: read the task, answer a
 * timed question, see a review. It runs in the browser only and saves nothing.
 */
export function HeroDemo() {
  const [tab, setTab] = useState<Tab>("Task");
  const [left, setLeft] = useState(90);
  const [answer, setAnswer] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (tab !== "Surprise question" || sent || left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [tab, sent, left]);

  function send() {
    setSent(true);
    setTab("Review");
  }

  function restart() {
    setLeft(90);
    setAnswer("");
    setSent(false);
    setTab("Task");
  }

  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const timedOut = left <= 0 && !sent;

  return (
    <div className="rounded-3xl bg-white ring-1 ring-slate-300">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div role="tablist" aria-label="Sample task" className="flex gap-4">
          {tabs.map((t) => (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cx("border-b-2 pb-1 text-sm font-semibold transition-colors", tab === t ? "border-ink text-ink" : "border-transparent text-slate-500 hover:text-ink")}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="hidden text-xs text-slate-500 sm:block">Sample. Nothing is saved.</span>
      </div>

      <div className="min-h-[21rem] p-4 sm:p-5">
        {tab === "Task" && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Day 2, task 1 of 3, Junior Data Analyst</p>
            <h3 className="font-display mt-1 text-xl font-bold">Find why refunds spiked last week</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Your manager Adeola needs a short note for the product team. Use the table, say what changed and what you would check next.</p>
            <table className="mt-4 w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-slate-500">
                  <th className="py-1.5 font-medium">date</th>
                  <th className="py-1.5 font-medium">channel</th>
                  <th className="py-1.5 text-right font-medium">refunds</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r[0]} className="border-b border-slate-200">
                    <td className="py-1.5">{r[0]}</td>
                    <td className="py-1.5">{r[1]}</td>
                    <td className={cx("py-1.5 text-right", Number(r[2]) > 50 && "font-bold text-rose-700")}>{r[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" onClick={() => setTab("Surprise question")} className="mt-5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white">
              Hand it in and get the question
            </button>
          </div>
        )}

        {tab === "Surprise question" && (
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">From Adeola, right after your hand-in</p>
              <span className={cx("rounded-md px-2 py-0.5 font-mono text-xs font-bold", left <= 15 ? "bg-rose-100 text-rose-700" : "bg-lime text-ink")} aria-live="off">
                {left}s
              </span>
            </div>
            <div className="mt-2 h-1 bg-slate-200">
              <div className="h-1 bg-ink transition-[width] duration-1000 ease-linear" style={{ width: `${(left / 90) * 100}%` }} />
            </div>
            <h3 className="font-display mt-4 text-xl font-bold">Why did you point at the web channel and not the app?</h3>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onPaste={(e) => e.preventDefault()}
              disabled={timedOut}
              rows={4}
              placeholder="Type your answer. Pasting is switched off here, the same as in a real week."
              className="field mt-3 text-sm"
              aria-label="Your answer to the sample question"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500">{timedOut ? "Time is up. In a real week this counts as no answer." : `${words} ${words === 1 ? "word" : "words"} typed`}</p>
              <button type="button" onClick={timedOut ? restart : send} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white">
                {timedOut ? "Try again" : "Send answer"}
              </button>
            </div>
          </div>
        )}

        {tab === "Review" && (
          <div>
            <div className="flex items-center gap-4">
              <ScoreRing score={88} size={72} stroke={7} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Sample review</p>
                <p className="font-display text-xl font-bold">Meets expectations</p>
              </div>
            </div>
            <dl className="mt-4 divide-y divide-slate-200 border-y border-slate-200 text-sm">
              <div className="grid grid-cols-[7rem_1fr] gap-3 py-2.5">
                <dt className="font-semibold">What worked</dt>
                <dd className="text-slate-600">You tied the jump to the web release on the 16th and gave the numbers.</dd>
              </div>
              <div className="grid grid-cols-[7rem_1fr] gap-3 py-2.5">
                <dt className="font-semibold">To improve</dt>
                <dd className="text-slate-600">Say how sure you are, and name the one check that would confirm it.</dd>
              </div>
              <div className="grid grid-cols-[7rem_1fr] gap-3 py-2.5">
                <dt className="font-semibold">Your answer</dt>
                <dd className="text-slate-600">{sent && answer.trim() ? `"${answer.trim().slice(0, 140)}"` : "Answer the surprise question to see it shown here, as it is on a proof page."}</dd>
              </div>
            </dl>
            <button type="button" onClick={restart} className="mt-4 text-sm font-semibold text-brand-700 underline underline-offset-4">
              Start the sample again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
