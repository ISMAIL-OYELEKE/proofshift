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
