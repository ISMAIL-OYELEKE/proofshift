/**
 * Growth is measured on revisions: the same task, before and after the
 * manager's feedback. Comparing Day 1 with Day 5 punished candidates,
 * because Day 1 is easy onboarding and Day 5 is the hardest work.
 */
export type RevisableTask = { revisedFrom: number | null; score: number | null };

export function revisionGrowth(tasks: RevisableTask[]) {
  const revised = tasks.filter((t): t is { revisedFrom: number; score: number } => t.revisedFrom != null && t.score != null);
  if (revised.length === 0) return null;
  const gain = Math.round(revised.reduce((sum, t) => sum + (t.score - t.revisedFrom), 0) / revised.length);
  return { gain, count: revised.length };
}

/** Plain-language description of how an answer was written, for the proof page. */
export function describeSignals(s: { activeSeconds: number; typedChars: number; pastedChars: number }) {
  const parts: string[] = [];
  if (s.activeSeconds >= 60) parts.push(`about ${Math.round(s.activeSeconds / 60)} min on task`);
  else if (s.activeSeconds > 0) parts.push("under a minute on task");
  const total = s.typedChars + s.pastedChars;
  if (total > 0) {
    const typed = Math.round((s.typedChars / total) * 100);
    parts.push(typed >= 80 ? `mostly typed (${typed}%)` : typed >= 40 ? `partly pasted (${typed}% typed)` : `mostly pasted (${typed}% typed)`);
  }
  return parts.join(" · ");
}
