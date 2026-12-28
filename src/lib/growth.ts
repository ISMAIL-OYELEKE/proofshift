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
