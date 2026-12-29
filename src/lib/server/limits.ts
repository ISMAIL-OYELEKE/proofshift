import "server-only";

export const LIMITS = {
  simulationsPerDay: Number(process.env.SIMULATIONS_PER_DAY ?? 3),
  // Across every account, so a wave of sign-ups can't run up the AI bill.
  simulationsPerDayEveryone: Number(process.env.SIMULATIONS_PER_DAY_EVERYONE ?? 60),
  attemptsPerTask: 2,
  chatMessagesPerTask: 20,
  maxAdChars: 8000,
  maxSubmissionChars: 12000,
  maxChatChars: 1500,
};
