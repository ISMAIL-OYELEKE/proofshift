import type { FinalReview, FollowUpGrade } from "./schemas";

/** Seconds the candidate gets to answer the manager's follow-up question. */
export const FOLLOWUP_SECONDS = 90;
export const FOLLOWUP_MAX_CHARS = 1200;

/** Answers sent after this many seconds are late (the 90 seconds plus slack for a slow connection). */
export const FOLLOWUP_LATE_SECONDS = 100;

/** A task whose follow-up answer failed can score at most this on the proof page. */
export const FOLLOWUP_FAIL_CAP = 50;

export function cappedScore(score: number | null, grade: FollowUpGrade | null | undefined) {
  if (score == null || grade !== "fail") return score;
  return Math.min(score, FOLLOWUP_FAIL_CAP);
}

/** Answers too empty to be worth sending to the AI. */
export function obviouslyEmpty(answer: string) {
  const a = answer.trim();
  return a === "" || a === "(no answer)" || a.replace(/[^\p{L}\p{N}]/gu, "").length < 3;
}

const RATINGS: FinalReview["rating"][] = ["Developing", "Solid", "Strong", "Outstanding"];

/**
 * The overall rating can't hide follow-ups the candidate couldn't explain:
 * a third or more failed means Developing; two or more, at most Solid; one,
 * at most Strong.
 */
export function ratingCeiling(failed: number, total: number): FinalReview["rating"] {
  if (total > 0 && failed * 3 >= total) return "Developing";
  if (failed >= 2) return "Solid";
  if (failed === 1) return "Strong";
  return "Outstanding";
}

export function capRating(rating: FinalReview["rating"], ceiling: FinalReview["rating"]) {
  return RATINGS[Math.min(RATINGS.indexOf(rating), RATINGS.indexOf(ceiling))];
}

/**
 * End-of-week skill levels come from the task reviews, so the proof page can't
 * show 3 out of 5 for a skill that scored 5 out of 5 on every task. A task
 * whose follow-up failed counts at most 2 for its skills, a weak one at most 3.
 * Keys are lower-case skill names.
 */
export function skillLevelsFromTasks(tasks: { skillScores: { skill: string; score: number }[]; grade: FollowUpGrade | null | undefined }[]) {
  const sums = new Map<string, { total: number; n: number }>();
  for (const t of tasks) {
    const ceiling = t.grade === "fail" ? 2 : t.grade === "weak" ? 3 : 5;
    for (const s of t.skillScores) {
      const key = s.skill.trim().toLowerCase();
      const entry = sums.get(key) ?? { total: 0, n: 0 };
      entry.total += Math.min(s.score, ceiling);
      entry.n += 1;
      sums.set(key, entry);
    }
  }
  return new Map([...sums].map(([k, v]) => [k, Math.round(v.total / v.n)]));
}
