import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newRun,
  runStore,
  answer,
  record,
  totals,
  report,
  statuses,
} from "./runs.mjs";

const step = {
  id: "edit-error",
  version: 1,
  scenario: "Edit",
  label: "Save without a name",
  expected: "Keep the description",
};
const steps = [step, { ...step, id: "edit-cancel" }];
const labels = {
  real: "Real app",
  practice: "Practice",
  history: "Previous results",
  ...Object.fromEntries(statuses.map((s) => [s, s])),
};
function memory() {
  const data = new Map([["emf-design.lang", "ru"]]);
  return {
    data,
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i],
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  };
}

test("two same-named runs on one device retain independent notes and modes", () => {
  const disk = memory(),
    store = runStore(disk);
  const a = newRun("real"),
    b = newRun("practice");
  a.name = b.name = "Release 1";
  record(a, step, "failed", "Local & private");
  assert.equal(disk.length, 1);
  store.save(a);
  store.save(b);
  assert.equal(store.list().length, 2);
  assert.equal(
    answer(store.load(a.id), { ...step, label: "Сохранить" }).note,
    "Local & private",
  );
  assert.deepEqual(totals(store.load(b.id), steps), {
    untested: 2,
    passed: 0,
    failed: 0,
    blocked: 0,
    na: 0,
  });
  store.remove(a.id);
  assert.equal(store.list()[0].id, b.id);
  store.clear();
  assert.deepEqual([...disk.data], [["emf-design.lang", "ru"]]);
});

test("a semantic step revision preserves history without counting an old pass", () => {
  const run = newRun("real");
  record(run, step, "passed", "original note");
  const revised = { ...step, version: 2, expected: "New rule" };
  assert.equal(answer(run, revised).state, "untested");
  record(run, revised, "blocked", "new note");
  assert.equal(totals(run, [revised]).blocked, 1);
  assert.equal(totals(run, [revised]).passed, 0);
  const text = report(run, [revised], labels, true);
  for (const word of [
    "Real app",
    "original note",
    "new note",
    "New rule",
    "Previous results",
  ])
    assert.ok(text.includes(word));
  assert.doesNotMatch(
    report(run, [revised], labels, false),
    /original note|new note/,
  );
});

test("unavailable storage cannot erase a draft or overwrite another tab", () => {
  const disk = memory(),
    store = runStore(disk),
    a = newRun("real");
  a.name = "test";
  store.save(a);
  const other = store.load(a.id);
  record(a, step, "na", "kept");
  store.save(a);
  assert.throws(() => store.save(other));
  store.remove(a.id);
  assert.throws(() => store.save(a));
  disk.setItem = () => {
    throw Error("quota");
  };
  const b = newRun("practice");
  b.name = "  new  ";
  record(b, step, "passed", "my note");
  assert.throws(() => store.save(b));
  assert.match(report(b, steps, labels, true), /my note/);
  assert.ok(report(b, steps, labels, true).split("\n")[0].endsWith(b.name));
  assert.equal(store.list().length, 0);
});

test("a stale draft can be exported after another tab edits or removes its run", () => {
  const store = runStore(memory());
  const local = newRun("practice");
  local.name = "Local";
  store.save(local);
  const other = store.load(local.id);
  assert.equal(store.isCurrent(local), true);
  record(local, step, "blocked", "export this draft");
  record(other, step, "passed", "other tab");
  store.save(other);
  assert.equal(store.isCurrent(local), false);
  assert.throws(() => store.save(local), /changed or removed/);
  assert.equal(answer(store.load(local.id), step).note, "other tab");
  store.remove(other.id);
  assert.equal(store.isCurrent(other), false);
  assert.throws(() => store.save(other), /changed or removed/);
  assert.equal(store.list().length, 0);
  assert.match(report(local, steps, labels, true), /export this draft/);
});
