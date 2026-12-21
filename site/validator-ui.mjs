import {
  checkValue,
  checkCSS,
  applyFixes,
  compatible,
  defaultTarget,
  roles,
} from "./validator-core.mjs";

// Pasted text is only ever displayed as text, including in the copy fallback.
function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

export function initValidator() {
  const root = document.querySelector("[data-validator]");
  const find = (selector) => root.querySelector(selector);
  const { text, tokens: entries } = JSON.parse(
    find("[data-validator-data]").textContent,
  );
  const tokens = new Map(entries);
  for (const element of root.querySelectorAll("[data-interactive]"))
    element.hidden = false;

  function verdict(row) {
    const line = node("div", "", "v-line");
    line.append(node("strong", text[row.state], "v-status"));
    if (row.target)
      line.append(node("code", `${row.target} · ${row.expected}`));
    if (["syntax", "conflict", "role", "fallback"].includes(row.reason))
      line.append(node("span", text[row.reason]));
    return line;
  }

  const sample = find("#example-role");
  if (sample) {
    const output = find("[data-example-result]");
    sample.onchange = () => {
      const row = checkValue(tokens, {
        role: sample.value,
        property: "border-radius",
        value: tokens.get("--emf-radius-lg"),
      });
      output.dataset.state = row.state;
      output.replaceChildren(verdict(row));
    };
    sample.onchange();
    return;
  }

  const article = root.closest("article");
  const status = article.querySelector(".copy-status");
  let timeout;
  async function copy(content) {
    clearTimeout(timeout);
    try {
      await navigator.clipboard.writeText(content.textContent);
      status.textContent = article.dataset.done;
    } catch {
      getSelection().selectAllChildren(content);
      status.textContent = article.dataset.manual;
    }
    timeout = setTimeout(() => (status.textContent = ""), 3000);
  }

  function suggestion(fix, label) {
    const line = node("div", "", "v-suggestion");
    const code = node("code", fix);
    const button = find(
      "[data-fix-template]",
    ).content.firstElementChild.cloneNode(true);
    button.setAttribute("aria-label", button.textContent + " · " + label);
    button.onclick = () => copy(code);
    line.append(code, button);
    return line;
  }

  const role = find("#check-role");
  const property = find("#check-property");
  const value = find("#check-value");
  const target = find("#check-target");
  const source = find("#css-source");
  const output = find("#css-output");
  const rulesView = find("[data-rules]");
  const choices = { roles: new Map(), targets: new Map() };
  const selected = new Set();
  let rules;

  function trackChanges() {
    root.toggleAttribute(
      "data-unsaved",
      Boolean(
        role.selectedIndex ||
          property.selectedIndex ||
          value.value !== value.defaultValue ||
          (!target.parentElement.hidden && target.value) ||
          source.value !== source.defaultValue ||
          choices.roles.size ||
          choices.targets.size ||
          selected.size,
      ),
    );
  }

  function fillTargets(select, key, chosen) {
    select.replaceChildren(new Option(text.token, ""));
    for (const name of compatible(tokens, key))
      select.add(new Option(name, name));
    select.value = chosen || "";
  }

  function compare() {
    const view = find("[data-check-result]");
    trackChanges();
    if (!value.value.trim()) {
      view.removeAttribute("data-state");
      view.textContent = text.enter;
      return;
    }
    const row = checkValue(tokens, {
      role: role.value,
      value: value.value,
      property: property.value,
      target: target.value,
    });
    view.dataset.state = row.state;
    view.replaceChildren(verdict(row));
    if (row.replacement)
      view.append(
        suggestion(`${property.value}: ${row.replacement};`, property.value),
      );
    if (row.reason === "token") view.append(node("span", text.token));
  }

  role.onchange = property.onchange = () => {
    const name = defaultTarget(role.value, property.value);
    target.parentElement.hidden = Boolean(name);
    fillTargets(target, property.value, name);
    compare();
  };
  value.oninput = target.onchange = compare;
  role.onchange();

  function updateOutput() {
    output.textContent = applyFixes(source.value, rules, selected);
    find("[data-selected]").textContent = `${text.selected} · ${selected.size}`;
    find("[data-copy-css]").disabled = !output.textContent;
    trackChanges();
  }

  function choose(select, map, key) {
    if (select.value) map.set(key, select.value);
    else map.delete(key);
    renderRules();
    document.getElementById(select.id).focus({ preventScroll: true });
  }

  function componentPicker(rule, index) {
    const select = node("select");
    select.id = "rule-role-" + index;
    select.dataset.role = "";
    select.setAttribute("aria-label", `${text.component} · ${rule.selector}`);
    select.add(new Option(text.choose, ""));
    for (const key of roles) select.add(new Option(text[key], key));
    select.value = rule.role || "";
    select.onchange = () => {
      for (const row of rule.declarations) {
        selected.delete(row.start);
        choices.targets.delete(row.start);
      }
      choose(select, choices.roles, index);
    };
    return select;
  }

  function renderRow(rule, row) {
    const item = node("div", "", "v-row");
    item.dataset.state = row.state;
    const label = `${rule.selector} · ${row.original}`;
    item.append(node("code", row.original, "v-original"), verdict(row));
    if (
      rule.role &&
      row.state !== "unchecked" &&
      !defaultTarget(rule.role, row.property)
    ) {
      const select = node("select");
      select.id = "rule-target-" + row.start;
      select.dataset.target = "";
      select.setAttribute("aria-label", `${text.target} · ${label}`);
      fillTargets(select, row.property, row.target);
      select.onchange = () => {
        selected.delete(row.start);
        choose(select, choices.targets, row.start);
      };
      item.append(select);
    }
    if (row.fix) {
      const line = suggestion(row.fix, label);
      const include = node("label");
      const check = node("input");
      check.type = "checkbox";
      check.dataset.fix = "";
      check.checked = selected.has(row.start);
      check.setAttribute("aria-label", `${text.select} · ${label}`);
      check.onchange = () => {
        if (check.checked) selected.add(row.start);
        else selected.delete(row.start);
        updateOutput();
      };
      include.append(check, text.select);
      line.append(include);
      item.append(line);
    }
    return item;
  }

  function renderRules() {
    rules = checkCSS(tokens, source.value, choices);
    const counts = { match: 0, fix: 0, review: 0, unchecked: 0 };
    rulesView.replaceChildren();
    rules.forEach((rule, index) => {
      const group = node("div");
      group.dataset.rule = index;
      if (rule.selector) {
        const head = node("div", "", "v-bar");
        head.append(node("code", rule.selector));
        if (rule.needsRole) head.append(componentPicker(rule, index));
        else if (rule.role) head.append(node("strong", text[rule.role]));
        group.append(head);
      }
      for (const row of rule.declarations) {
        counts[row.state]++;
        group.append(renderRow(rule, row));
      }
      rulesView.append(group);
    });
    find("[data-summary]").textContent = rules.length
      ? Object.entries(counts)
          .map(([key, n]) => `${text[key]} ${n}`)
          .join(" · ")
      : text.empty;
    updateOutput();
  }

  // Offsets and selector choices are valid only for the exact source inspected.
  source.oninput = () => {
    choices.roles.clear();
    choices.targets.clear();
    selected.clear();
    renderRules();
  };
  find("[data-copy-css]").onclick = () => copy(output);
  renderRules();
}
