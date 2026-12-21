// Names and translated labels are display text. Only immutable IDs identify records.
export const statuses = ["untested", "passed", "failed", "blocked", "na"];
export function newRun(mode) {
  return {
    id: crypto.randomUUID(),
    mode,
    name: "",
    results: {},
    revision: null,
  };
}
const key = (step) => step.id + "@" + step.version;
export function answer(run, step) {
  return run.results[key(step)] ?? { state: "untested", note: "" };
}
export function record(run, step, state, note) {
  run.results[key(step)] = {
    state,
    note,
    label: step.label,
    expected: step.expected,
  };
}
export function totals(run, steps) {
  const counts = Object.fromEntries(statuses.map((s) => [s, 0]));
  for (const step of steps) counts[answer(run, step).state]++;
  return counts;
}
export function report(run, steps, labels, includeNotes) {
  const counts = totals(run, steps);
  const lines = [
    labels[run.mode] + " · " + (run.name.trim() ? run.name : labels.untitled),
    statuses.map((s) => labels[s] + " " + counts[s]).join("  ·  "),
  ];
  function write(step, result) {
    lines.push("[" + labels[result.state] + "] " + step.label, step.expected);
    if (includeNotes && result.note) lines.push(result.note);
  }
  let scenario;
  for (const step of steps) {
    if (scenario !== step.scenario) {
      scenario = step.scenario;
      lines.push("", scenario);
    }
    write(step, answer(run, step));
  }
  // An older revision may describe a different test. Keep its original wording.
  const active = new Set(steps.map(key));
  const history = Object.keys(run.results).filter((k) => !active.has(k));
  if (history.length) lines.push("", labels.history);
  for (const k of history) write(run.results[k], run.results[k]);
  return lines.join("\n");
}

const prefix = "emf-design.checklists.v1.";
function parse(raw, id) {
  if (!raw) return null;
  try {
    const r = JSON.parse(raw);
    if (
      r.id === id &&
      ["real", "practice"].includes(r.mode) &&
      typeof r.name === "string" &&
      typeof r.revision === "string" &&
      r.results &&
      !Array.isArray(r.results) &&
      typeof r.results === "object" &&
      Object.values(r.results).every(
        (item) =>
          statuses.includes(item.state) &&
          [item.note, item.label, item.expected].every(
            (v) => typeof v === "string",
          ),
      )
    )
      return r;
  } catch {
    /* A corrupt record must not prevent access to other runs. */
  }
  return null;
}
export class RunConflict extends Error {}

export function runStore(storage) {
  const keys = () =>
    Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(
      (k) => k?.startsWith(prefix),
    );
  const load = (id) => parse(storage.getItem(prefix + id), id);
  const isCurrent = (run) => {
    const raw = storage.getItem(prefix + run.id);
    return (
      (raw === null ? null : parse(raw, run.id)?.revision) === run.revision
    );
  };
  return {
    load,
    isCurrent,
    list: () =>
      keys()
        .map((k) => load(k.slice(prefix.length)))
        .filter(Boolean),
    save(run) {
      if (!isCurrent(run)) throw new RunConflict("Run changed or removed");
      const revision = crypto.randomUUID();
      storage.setItem(prefix + run.id, JSON.stringify({ ...run, revision }));
      run.revision = revision;
    },
    remove: (id) => storage.removeItem(prefix + id),
    clear: () => keys().forEach((k) => storage.removeItem(k)),
  };
}
