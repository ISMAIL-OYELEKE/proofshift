import "server-only";

export const LIMITS = {
  simulationsPerDay: Number(process.env.SIMULATIONS_PER_DAY ?? 3),
  // Across every account, so a wave of sign-ups can't run up the AI bill.
  simulationsPerDayEveryone: Number(process.env.SIMULATIONS_PER_DAY_EVERYONE ?? 60),
  // Hiring mode: writing a job's tasks costs several AI calls, and every candidate's reviews cost more.
  jobsPerDay: Number(process.env.JOBS_PER_DAY ?? 3),
  candidatesPerJob: Number(process.env.CANDIDATES_PER_JOB ?? 30),
  attemptsPerTask: 2,
  chatMessagesPerTask: 20,
  maxAdChars: 8000,
  maxSubmissionChars: 12000,
  maxChatChars: 1500,
};
