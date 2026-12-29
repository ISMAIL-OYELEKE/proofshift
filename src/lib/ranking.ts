/** What the employer's list needs to know about one candidate. */
export type Rankable = { status: "active" | "completed"; runningScore: number | null; proof: { averageScore: number | null; explained: { passed: number; total: number } | null } | null };

const share = (e: { passed: number; total: number } | null | undefined) => (e && e.total > 0 ? e.passed / e.total : 0);

/**
 * Orders candidates for the employer: finished candidates first, by final
 * score, and between equal scores the one who could explain more of their own
 * work. Candidates still working come after, by their score so far.
 */
export function rankCandidates<T extends Rankable>(runs: T[]): T[] {
  const done = (r: T) => (r.proof ? 1 : 0);
  const score = (r: T) => r.proof?.averageScore ?? r.runningScore ?? -1;
  return [...runs].sort((a, b) => done(b) - done(a) || score(b) - score(a) || share(b.proof?.explained) - share(a.proof?.explained));
}
