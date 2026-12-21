import {
  newRun,
  record,
  answer,
  totals,
  report,
  runStore,
  RunConflict,
} from "./runs.mjs";
import { enablePractice } from "./practice.mjs";

export function initChecklists(root) {
  const $ = (sel) => root.querySelector(sel);
  const all = (sel) => [...root.querySelectorAll(sel)];
  const words = JSON.parse(root.dataset.words);
  const name = $("[data-run-name]"),
    save = $("[data-save]"),
    status = $("[data-status]");
  const reportDialog = $("[data-report-dialog]");
  const steps = all("[data-step]").map((row) => ({
    id: row.dataset.step,
    version: Number(row.dataset.version),
    scenario: row.closest("section").querySelector("h2").textContent,
    label: row.querySelector("[data-action]").textContent,
    expected: row.querySelector("[data-expected]").textContent,
    field: row.querySelector("select"),
    note: row.querySelector("textarea"),
  }));
  // Clone the original hidden demos, never a previous run's live controls.
  const pristine = all("[data-demo]").map((demo) => demo.cloneNode(true));
  let run = newRun("practice");
  const store = () => runStore(window.localStorage);
  function update() {
    const n = steps.length - totals(run, steps).untested;
    $("progress").max = steps.length;
    $("progress").value = n;
    $(".lab-progress output").textContent =
      n + " / " + steps.length + " " + words.marked;
    $("#lab-privacy").hidden = !name.value.trim();
    save.disabled =
      root.hasAttribute("data-conflict") ||
      !name.value.trim() ||
      (!!run.revision && !root.hasAttribute("data-unsaved"));
  }
  function mark(dirty) {
    root.toggleAttribute("data-unsaved", dirty);
    status.textContent = root.hasAttribute("data-conflict")
      ? words.conflict
      : dirty
        ? words.changed
        : run.revision
          ? words.saved
          : words.ephemeral;
    update();
  }
  function conflict() {
    root.setAttribute("data-conflict", "");
    mark(true);
  }
  function discard() {
    return !root.hasAttribute("data-unsaved") || window.confirm(words.discard);
  }
  function load(next) {
    root.removeAttribute("data-conflict");
    run = next;
    name.value = run.name;
    for (const btn of all("[data-mode]"))
      btn.setAttribute("aria-pressed", String(btn.dataset.mode === run.mode));
    all("[data-demo]").forEach((demo, i) => {
      const fresh = pristine[i].cloneNode(true);
      demo.replaceWith(fresh);
      if (run.mode === "practice") enablePractice(fresh);
    });
    for (const hint of all(".lab-hint"))
      hint.textContent = words[run.mode + "Hint"];
    for (const step of steps) {
      const result = answer(run, step);
      step.field.value = result.state;
      step.note.value = result.note;
    }
    reportDialog.querySelector("[data-include]").checked = false;
    mark(false);
  }
  function reveal() {
    const links = all(".lab-links a");
    const active = links.find((a) => a.hash === location.hash) ?? links[0];
    for (const link of links) {
      const current = link === active;
      $(link.hash).hidden = !current;
      if (current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    // The browser cannot focus a fragment while its scenario is hidden.
    if (location.hash === active.hash) {
      const section = $(active.hash);
      section.focus({ preventScroll: true });
      section.scrollIntoView();
    }
  }
  addEventListener("hashchange", reveal);

  for (const btn of all("[data-mode]"))
    btn.onclick = () => {
      if (run.mode !== btn.dataset.mode && discard())
        load(newRun(btn.dataset.mode));
    };
  $("[data-new]").onclick = () => {
    if (discard()) {
      load(newRun(run.mode));
      name.focus();
    }
  };
  name.oninput = () => {
    run.name = name.value;
    mark(true);
  };
  for (const step of steps) {
    const edit = () => {
      record(run, step, step.field.value, step.note.value);
      mark(true);
    };
    step.field.onchange = edit;
    step.note.oninput = edit;
  }
  function remove(selected) {
    if (
      !confirm(
        selected
          ? words.remove + " · " + selected.name + "?"
          : words.clearAll + "?",
      )
    )
      return;
    const current = run.revision && (!selected || selected.id === run.id);
    if (current && !discard()) return;
    try {
      if (selected) store().remove(selected.id);
      else store().clear();
      if (current) load(newRun(run.mode));
      if (!root.hasAttribute("data-conflict"))
        status.textContent = words.deleted;
      refreshList();
      $(".lab-saved summary").focus();
    } catch {
      status.textContent = words.removeError;
    }
  }
  function refreshList() {
    const list = $("[data-list]");
    list.replaceChildren();
    $("[data-clear-runs]").hidden = true;
    try {
      const saved = store().list();
      $("[data-count]").textContent = "(" + saved.length + ")";
      $("[data-clear-runs]").hidden = !saved.length;
      for (const item of saved) {
        const row = document.createElement("div");
        row.className = "lab-row";
        const label = document.createElement("span");
        label.textContent =
          item.name + " · " + words[item.mode] + " · " + item.id.slice(0, 8);
        const action = (text, fn) => {
          const button = document.createElement("button");
          button.textContent = text;
          button.setAttribute("aria-label", text + " " + label.textContent);
          button.onclick = fn;
          row.append(button);
        };
        row.append(label);
        action(words.resume, () => {
          if (!discard()) return;
          try {
            const saved = store().load(item.id);
            if (!saved) throw Error("Missing run");
            load(saved);
            $(".lab-saved").open = false;
            name.focus();
          } catch {
            status.textContent = words.loadError;
            refreshList();
          }
        });
        action(words.remove, () => remove(item));
        list.append(row);
      }
    } catch {
      list.textContent = words.loadError;
    }
  }
  $("[data-clear-runs]").onclick = () => remove(null);
  save.onclick = () => {
    if (!run.name.trim() || root.hasAttribute("data-conflict")) return;
    try {
      store().save(run);
      mark(false);
      refreshList();
    } catch (error) {
      if (error instanceof RunConflict) conflict();
      else status.textContent = words.error;
    }
  };
  addEventListener("storage", () => {
    refreshList();
    if (!run.revision) return;
    try {
      if (!store().isCurrent(run)) conflict();
    } catch {
      mark(true);
      status.textContent = words.loadError;
    }
  });
  const pre = reportDialog.querySelector("pre");
  const feedback = reportDialog.querySelector("[role=status]");
  const include = $("[data-include]");
  function preview() {
    feedback.textContent = "";
    pre.textContent = report(run, steps, words, include.checked);
  }
  $("[data-report]").onclick = () => {
    include.checked = false;
    preview();
    reportDialog.showModal();
  };
  $("[data-close]").onclick = () => reportDialog.close();
  reportDialog.onclose = () => {
    // A queued close event can arrive after the next report has opened.
    if (reportDialog.open) return;
    pre.textContent = "";
    include.checked = false;
  };
  include.onchange = preview;
  $("[data-copy-report]").onclick = async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent);
      feedback.textContent = root.closest("article").dataset.done;
    } catch {
      pre.focus();
      getSelection().selectAllChildren(pre);
      feedback.textContent = root.closest("article").dataset.manual;
    }
  };
  $("[data-download]").onclick = () => {
    const a = document.createElement("a");
    const url = URL.createObjectURL(
      new Blob([pre.textContent], { type: "text/plain;charset=utf-8" }),
    );
    a.href = url;
    a.download = "emf-" + run.mode + "-" + run.id.slice(0, 8) + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  load(run);
  refreshList();
  for (const node of all(".lab-tools, .lab-progress, .lab-fields"))
    node.hidden = false;
  reveal();
  root.dataset.ready = "true";
}
