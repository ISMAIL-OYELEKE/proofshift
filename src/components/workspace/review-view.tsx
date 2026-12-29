import type { Review } from "@/lib/schemas";
import { Badge } from "../ui";

const verdicts = { exceeds: ["Exceeds expectations", "lime"], meets: ["Meets expectations", "green"], needs_work: ["Needs work", "amber"] } as const;

export function ReviewView({ review, managerName }: { review: Review; managerName: string }) {
  const [label, tone] = verdicts[review.verdict];
  return (
    <div className="mt-4 border-t border-slate-200 pt-4">
      <div className="flex items-center gap-2">
        <p className="text-sm font-semibold">Review from {managerName}</p>
        <Badge tone={tone}>{label}</Badge>
      </div>
      <p className="mt-2 text-sm text-slate-700">{review.managerNote}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-brand-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">What worked</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-700">
            {review.whatWorked.length ? review.whatWorked.map((w) => <li key={w}>{w}</li>) : <li className="list-none -ml-5 text-slate-500">Nothing yet.</li>}
          </ul>
        </div>
        <div className="rounded-2xl bg-amber-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">To improve</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-700">
            {review.toImprove.length ? review.toImprove.map((w) => <li key={w}>{w}</li>) : <li className="list-none -ml-5 text-slate-500">Nothing major. Keep it up.</li>}
          </ul>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {review.skillScores.map((s) => (
          <li key={s.skill} className="text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{s.skill}</span>
              <span className="text-slate-500">{s.score}/5</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100">
              <div className="bar-grow h-1.5 rounded-full bg-brand-500" style={{ width: `${(s.score / 5) * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-slate-500">{s.comment}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
