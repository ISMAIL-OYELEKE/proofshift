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

/** Plain-language description of how an answer was written, for the proof page. Always says something. */
export function describeSignals(s: { activeSeconds: number; typedChars: number; pastedChars: number }, hasFiles = false) {
  const parts: string[] = [];
  parts.push(s.activeSeconds >= 60 ? `about ${Math.round(s.activeSeconds / 60)} min on task` : "under a minute on task");
  const total = s.typedChars + s.pastedChars;
  if (total > 0) {
    const typed = Math.round((s.typedChars / total) * 100);
    parts.push(typed >= 100 ? "all typed" : typed >= 80 ? `mostly typed (${typed}%)` : typed >= 40 ? `partly pasted (${typed}% typed)` : typed > 0 ? `mostly pasted (${typed}% typed)` : "all pasted");
  } else {
    parts.push(hasFiles ? "handed in as files, nothing typed" : "nothing typed");
  }
  return parts.join(" · ");
}
