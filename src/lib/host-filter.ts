/**
 * The hosting firewall rejects any request whose body contains a parent-folder
 * path ("../"), because it looks like an attempt to read files on the server.
 * That rule can't be changed on our hosting plan, so we check for it in the
 * browser and explain it, instead of letting the hand-in fail with no reason.
 */
const PARENT_PATH = /\.\.[\\/]/;

export type FilterHit = { where: string; line: number; text: string };

export function findFilterHit(text: string, where: string): FilterHit | null {
  if (!PARENT_PATH.test(text)) return null;
  const lines = text.split("\n");
  const index = lines.findIndex((l) => PARENT_PATH.test(l));
  return { where, line: index + 1, text: lines[index].trim().slice(0, 80) };
}

export function filterHitMessage(hit: FilterHit) {
  return `${hit.where}, line ${hit.line} contains "../" (${hit.text}). Our host's security filter rejects that pattern, so this hand-in would be blocked. Change it to "./", or attach a screenshot or PDF of the code instead.`;
}

export const FILTER_BLOCKED_MESSAGE =
  "Our host's security filter blocked this before it reached your manager. It rejects some code patterns, such as \"../\" or script tags. Remove them, or attach a screenshot or PDF of the code instead. Your work is still here.";

/** Reads the error from a failed API call, including a block by the hosting firewall (which is not JSON). */
export async function apiError(res: Response, fallback: string) {
  const body = await res.json().catch(() => null);
  if (body?.error) return String(body.error);
  if (res.status === 403) return FILTER_BLOCKED_MESSAGE;
  return fallback;
}
