// Public design patterns and the card/table example in the prompt library.
// A selector must match a known role exactly. Never infer a role from a value.
const patterns = {
  table: ["table,.table", { "border-radius": "radius-table" }],
  card: [
    ".card",
    { "border-radius": "radius-lg", "background-color": "color-bg-container" },
  ],
  rowHover: [
    "tr:hover,table tr:hover,.table-row:hover",
    { "background-color": "color-bg-table-hover" },
  ],
  primary: [
    ".btn-primary,.button-primary,.primary-button,button.primary",
    { "background-color": "color-primary" },
  ],
  primaryHover: [
    ".btn-primary:hover,.button-primary:hover,.primary-button:hover,button.primary:hover",
    { "background-color": "color-primary-hover" },
  ],
  field: [".form-item", { "margin-bottom": "form-item-margin-bottom" }],
  alert: [
    ".alert-warning,.warning-alert",
    { "background-color": "color-warning-bg" },
  ],
  page: [
    "body,.page",
    { "background-color": "color-bg-page", color: "color-text" },
  ],
  custom: ["", {}],
};
export const roles = Object.keys(patterns);
const known = new Map();
for (const [role, [names]] of Object.entries(patterns))
  if (names) for (const name of names.split(",")) known.set(name, role);

const families = {
  "border-radius": "radius",
  color: "color",
  "background-color": "color",
  "border-color": "color",
  margin: "spacing",
  "margin-bottom": "spacing",
  padding: "spacing",
  gap: "spacing",
  "font-family": "font",
};
export const properties = Object.keys(families);

export function compatible(tokens, property) {
  return [...tokens.keys()].filter(
    (name) =>
      name.startsWith("--emf-" + families[property] + "-") ||
      (property === "margin-bottom" &&
        name === "--emf-form-item-margin-bottom"),
  );
}

export function defaultTarget(role, property) {
  if (!roles.includes(role) || !properties.includes(property)) return;
  const key = patterns[role][1][property];
  if (key) return "--emf-" + key;
  if (property === "font-family") return "--emf-font-family";
}

// Compare single literals, never computed styles. Leave compound values,
// nested functions, resource references and internal comments for review.
function supported(family, value) {
  if (/^(inherit|initial|unset|revert|revert-layer|currentcolor)$/i.test(value))
    return false;
  if (family === "font") {
    return value
      .split(",")
      .every((face) => /^(?:[\w -]+|"[\w -]+"|'[\w -]+')$/.test(face.trim()));
  }
  if (family === "color") {
    if (/^#(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i.test(value)) return true;
    if (/^[a-z]+$/i.test(value)) return true;
    const rgb = /^rgba?\(([^()]*)\)$/i.exec(value);
    if (!rgb) return false;
    const channels = rgb[1].split(",");
    return (
      [3, 4].includes(channels.length) &&
      channels.every((n) => /^(?:\d*\.)?\d+%?$/.test(n.trim()))
    );
  }
  return /^(?:0|-?(?:\d*\.)?\d+(?:px|em|rem|%))$/i.test(value);
}

function normalized(value) {
  if (value.startsWith("#")) return value.toLowerCase();
  return value
    .split(",")
    .map((part) => part.trim())
    .join(",");
}

// JS trim() also removes characters that can be part of a CSS identifier.
const nonCSSSpace = /[^\S \t\r\n\f]/;

export function checkValue(tokens, { role, property, value, target }) {
  const unchecked = { state: "unchecked", reason: "syntax" };
  if (!properties.includes(property) || nonCSSSpace.test(value))
    return unchecked;
  const raw = value.trim();
  const variable = /^var\(\s*(--[\w-]+)\s*(?:,([\s\S]*))?\)$/.exec(raw);
  const literal = variable ? variable[2]?.trim() : raw;
  if (literal !== undefined && !supported(families[property], literal))
    return unchecked;
  if (!roles.includes(role)) return { state: "review", reason: "component" };
  target = defaultTarget(role, property) || target;
  if (!target || !compatible(tokens, property).includes(target))
    return { state: "review", reason: "token" };
  const expected = tokens.get(target);
  const result = { target, expected };
  const equal =
    literal === undefined || normalized(literal) === normalized(expected);
  if (variable && variable[1] !== target) result.reason = "role";
  else if (!equal) result.reason = variable ? "fallback" : "value";
  else return { ...result, state: "match" };
  return {
    ...result,
    state: "fix",
    replacement: `var(${target}, ${expected})`,
  };
}

// Only separators outside comments, strings and balanced blocks count.
// An incomplete block, nested rule or at-rule is one opaque source range.
function* blocks(css) {
  const stack = [];
  let from = 0,
    open = -1,
    ends = [],
    invalid = false;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      if (end < 0) break;
      i = end + 1;
    } else if (ch === "\\") {
      // An escaped function name could conceal an unquoted URL.
      invalid = true;
      i++;
    } else if (ch === '"' || ch === "'") {
      while (++i < css.length && css[i] !== ch) if (css[i] === "\\") i++;
    } else if (ch === "{" || ch === "(" || ch === "[") {
      // Inside an unquoted URL, /* is path data, not a comment opener.
      if (
        ch === "(" &&
        css.slice(i - 3, i).toLowerCase() === "url" &&
        // Hash tokens and at-keywords such as #url and @url are not functions.
        !/[#@\w\u0080-\uffff-]/.test(css[i - 4] || "")
      ) {
        let start = i + 1;
        while (/[ \t\r\n\f]/.test(css[start])) start++;
        if (css[start] !== '"' && css[start] !== "'") {
          for (i = start; i < css.length && css[i] !== ")"; i++)
            if (css[i] === "\\") i++;
          if (i >= css.length) break;
          continue;
        }
      }
      if (ch === "{") {
        if (stack.length) invalid = true;
        else open = i;
      }
      stack.push({ "{": "}", "(": ")", "[": "]" }[ch]);
    } else if ("}])".includes(ch)) {
      if (stack.at(-1) !== ch) {
        invalid = true;
        continue;
      }
      stack.pop();
      if (!stack.length && ch === "}") {
        ends.push(i);
        yield { from, open, ends, end: i + 1, invalid };
        from = i + 1;
        open = -1;
        ends = [];
        invalid = false;
      }
    } else if (ch === ";") {
      if (stack.length === 1 && open >= 0) ends.push(i);
      if (!stack.length) {
        yield { from, end: i + 1, invalid: true };
        from = i + 1;
        invalid = false;
      }
    }
  }
  if (from < css.length) yield { from, end: css.length, invalid: true };
}

// Mask trivia with the same number of UTF-16 code units as the source.
// Read values and construct edits from the original text at those offsets.
function mask(text) {
  return text.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, (chunk) =>
    chunk.length >= 4 && chunk.endsWith("*/")
      ? " ".repeat(chunk.length)
      : chunk,
  );
}

function declaration(tokens, css, from, to, role, targets) {
  const raw = css.slice(from, to);
  const clean = mask(raw);
  if (!clean.trim()) return;
  const original = raw.trim() + (css[to] === ";" ? ";" : "");
  const colon = clean.indexOf(":");
  if (colon < 0 || nonCSSSpace.test(clean))
    return { original, state: "unchecked", reason: "syntax" };
  const property = clean.slice(0, colon).trim().toLowerCase();
  const body = clean
    .slice(colon + 1)
    .trimEnd()
    .replace(/!\s*important$/i, "")
    .trimEnd();
  const end = from + colon + 1 + body.length;
  const start = end - body.trimStart().length;
  const value = css.slice(start, end);
  const data = checkValue(tokens, {
    role,
    property,
    value,
    target: targets.get(start),
  });
  const row = { original, property, start, end, value, ...data };
  if (data.replacement)
    row.fix =
      (css.slice(from, start) + data.replacement + css.slice(end, to)).trim() +
      ";";
  return row;
}

export function checkCSS(
  tokens,
  css,
  { roles = new Map(), targets = new Map() } = {},
) {
  const rules = [];
  for (const { from, end, open, ends, invalid } of blocks(css)) {
    const original = css.slice(from, end).trim();
    if (invalid && !mask(original).trim()) continue;
    const heading = invalid ? "" : mask(css.slice(from, open));
    const selector = heading.trim();
    const group = selector.split(",").map((name) => name.trim());
    const simple =
      !nonCSSSpace.test(heading) &&
      group.every(
        (name) => known.has(name) || /^[.#]?-?[_a-zA-Z][\w-]*$/.test(name),
      );
    const inferred = known.get(group[0]);
    const conflict =
      simple &&
      group.length > 1 &&
      (!inferred || group.some((name) => known.get(name) !== inferred));
    const role =
      simple && !conflict ? inferred || roles.get(rules.length) : undefined;
    const declarations = [];
    if (simple && !conflict) {
      let start = open + 1;
      for (const to of ends) {
        const row = declaration(tokens, css, start, to, role, targets);
        if (row) declarations.push(row);
        start = to + 1;
      }
    }
    if (!declarations.length)
      declarations.push({
        original,
        state: "unchecked",
        reason: conflict ? "conflict" : "syntax",
      });
    const needsRole =
      !inferred && declarations.some((d) => d.state !== "unchecked");
    rules.push({ selector, role, needsRole, declarations });
  }
  return rules;
}

export function applyFixes(source, rules, selected) {
  let cursor = 0;
  const parts = [];
  for (const { declarations } of rules) {
    for (const { start, end, replacement } of declarations) {
      if (!replacement || !selected.has(start)) continue;
      parts.push(source.slice(cursor, start), replacement);
      cursor = end;
    }
  }
  return parts.join("") + source.slice(cursor);
}
