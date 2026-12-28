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
