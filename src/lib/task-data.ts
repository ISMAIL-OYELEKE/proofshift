/** Sample data is stored at the end of a task's scenario, after this marker. */
export const DATA_MARKER = "\n\nDATA\n";

export function joinScenario(scenario: string, data: string) {
  const d = data.trim();
  return d ? `${scenario.trim()}${DATA_MARKER}${d}` : scenario.trim();
}

export function splitScenario(scenario: string) {
  const i = scenario.indexOf(DATA_MARKER);
  return i === -1 ? { text: scenario, data: "" } : { text: scenario.slice(0, i), data: scenario.slice(i + DATA_MARKER.length) };
}

/** True when the text is a simple CSV: 2+ lines, each with the same number of commas (at least one). */
export function looksLikeCsv(text: string) {
  const lines = text.trim().split("\n").filter((l) => l.trim());
  if (lines.length < 2) return false;
  const commas = (l: string) => (l.match(/,/g) ?? []).length;
  const n = commas(lines[0]);
  return n > 0 && lines.every((l) => commas(l) === n);
}

const TITLE_FILLER = new Set(["a", "an", "the", "to", "with", "for", "of", "and", "in", "on", "at", "your", "our", "my", "task", "new", "day"]);
const titleWords = (title: string) =>
  new Set(
    title
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .map((w) => w.replace(/s$/, ""))
      .filter((w) => w.length > 1 && !TITLE_FILLER.has(w)),
  );

/** True when a task title shares two or more meaningful words with an earlier one, like "Code Review" and "Contribute to Code Review". */
export function repeatsEarlier(title: string, earlier: string[]) {
  const words = titleWords(title);
  return earlier.some((e) => [...titleWords(e)].filter((w) => words.has(w)).length >= 2);
}

/**
 * Drops tasks that repeat an earlier day's task (or each other), as long as
 * at least two tasks remain: a shorter day beats doing the same work twice.
 */
export function dropRepeats<T extends { title: string }>(tasks: T[], earlierTitles: string[]) {
  const kept: T[] = [];
  let removable = Math.max(0, tasks.length - 2);
  for (const t of tasks) {
    if (removable > 0 && repeatsEarlier(t.title, [...earlierTitles, ...kept.map((k) => k.title)])) removable -= 1;
    else kept.push(t);
  }
  return kept;
}
