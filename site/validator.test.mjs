import { test } from "node:test";
import assert from "node:assert/strict";
import { tokens } from "./tools.mjs";
import {
  checkValue,
  checkCSS,
  applyFixes,
  properties,
  compatible,
} from "./validator-core.mjs";

const table = "var(--emf-radius-table, 16px)";
const inspect = (source, options) => checkCSS(tokens, source, options);
const rows = (rules) => rules.flatMap((rule) => rule.declarations);
const states = (rules) => rows(rules).map((result) => result.state);
const all = (rules) => new Set(rows(rules).map((row) => row.start));

test("the same value can match, need a fix, or need a component", () => {
  const css =
    ".card { border-radius: 12px; }\ntable { border-radius: 12px; }\n.panel { border-radius: 12px; }";
  const rules = inspect(css);
  assert.deepEqual(states(rules), ["match", "fix", "review"]);
  assert.deepEqual(
    rows(rules).map((r) => r.target),
    ["--emf-radius-lg", "--emf-radius-table", undefined],
  );
  assert.equal(rows(rules)[1].fix, `border-radius: ${table};`);
  assert.equal(applyFixes(css, rules, new Set()), css);
  assert.equal(
    applyFixes(css, rules, all(rules)),
    css.replace(
      "table { border-radius: 12px",
      "table { border-radius: " + table,
    ),
  );
  const roles = new Map([[2, "card"]]);
  assert.deepEqual(states(inspect(css, { roles })), ["match", "fix", "match"]);
  roles.set(2, "table");
  assert.deepEqual(states(inspect(css, { roles })), ["match", "fix", "fix"]);
});

test("compare the exact role and the fallback, including a multi-comma stack", () => {
  const radius = (value) =>
    checkValue(tokens, { role: "table", property: "border-radius", value })
      .state;
  assert.equal(radius("16px"), "match");
  assert.equal(radius("var( --emf-radius-table )"), "match");
  assert.equal(radius(table), "match");
  assert.equal(radius("var(--emf-radius-table,12px)"), "fix");
  assert.equal(radius("var(--emf-radius-lg,16px)"), "fix");
  assert.equal(radius("var(--EMF-radius-table,16px)"), "fix");
  const font = tokens.get("--emf-font-family");
  const literal = (value) =>
    checkValue(tokens, { role: "page", property: "font-family", value }).state;
  assert.equal(literal(font), "match");
  assert.equal(literal(`var(--emf-font-family, ${font})`), "match");
  assert.equal(literal('var(--emf-font-family, "Inter")'), "fix");
  assert.equal(literal('var(--emf-font-family, "Inter", sans-serif)'), "fix");
});

test("keep duplicate declarations, Unicode, comments, whitespace, and priorities intact", () => {
  const css =
    "/* 🎨 } ; */\r\ntable /* 💡 */ {\r\n\tBORDER-RADIUS /**/ : /*💡*/ 12px /**/ ! /**/ ImPorTant; border-radius:4px!important; border-radius: 6px }";
  const rules = inspect(css);
  const [a, b, c] = rows(rules);
  assert.deepEqual(states(rules), ["fix", "fix", "fix"]);
  for (const { start, end, value } of [a, b, c])
    assert.equal(css.slice(start, end), value);
  assert.equal(
    applyFixes(css, rules, new Set([b.start])),
    css.replace("4px", table),
  );
  assert.equal(
    applyFixes(css, rules, all(rules)),
    css.replace(/12px|4px|6px/g, table),
  );
  assert.equal(b.fix, `border-radius:${table}!important;`);
  assert.equal(
    a.fix,
    `BORDER-RADIUS /**/ : /*💡*/ ${table} /**/ ! /**/ ImPorTant;`,
  );
});

test("shared rules with different or unknown roles stay untouched", () => {
  const css =
    ".card, table { border-radius: 12px } table, .panel {border-radius:4px} table, .table { border-radius: 12px }";
  const rules = inspect(css, {
    roles: new Map([
      [0, "table"],
      [1, "table"],
    ]),
  });
  assert.deepEqual(states(rules), ["unchecked", "unchecked", "fix"]);
  assert.equal(
    applyFixes(css, rules, all(rules)),
    css.slice(0, css.lastIndexOf("12px")) + table + " }",
  );
});

test("an unknown selector is identified for that rule only", () => {
  const css =
    ".panel {border-radius:12px;background-color:#fff}.panel{border-radius:12px}.scorecard{border-radius:12px}";
  const rules = inspect(css, { roles: new Map([[0, "table"]]) });
  assert.deepEqual(states(rules), ["fix", "review", "review", "review"]);
  assert.equal(rows(rules)[1].reason, "token");
  assert.equal(rows(rules)[2].reason, "component");
});

test("component states and form spacing are explicit, gaps need a chosen target", () => {
  const css = `.btn-primary{background-color:var(--emf-color-primary-hover)}
    .btn-primary:hover {background-color:var(--emf-color-primary)}
    tr:hover {background-color:var(--emf-color-primary-light)}
    .form-item {margin-bottom:14px; gap:16px}`;
  const rules = inspect(css);
  assert.deepEqual(states(rules), ["fix", "fix", "fix", "match", "review"]);
  assert.deepEqual(
    rows(rules).map((r) => r.target),
    [
      "--emf-color-primary",
      "--emf-color-primary-hover",
      "--emf-color-bg-table-hover",
      "--emf-form-item-margin-bottom",
      undefined,
    ],
  );
  const key = rows(rules).at(-1).start;
  const targets = new Map([[key, "--emf-spacing-unit"]]);
  assert.equal(
    rows(inspect(css, { targets })).at(-1).replacement,
    "var(--emf-spacing-unit, 8px)",
  );
  targets.set(key, "--emf-radius-table");
  assert.equal(rows(inspect(css, { targets })).at(-1).state, "review");
});

test("all nine properties and every published token support an explicit comparison", () => {
  assert.deepEqual([...properties].sort(), [
    "background-color",
    "border-color",
    "border-radius",
    "color",
    "font-family",
    "gap",
    "margin",
    "margin-bottom",
    "padding",
  ]);
  assert.equal(tokens.size, 31);
  const covered = new Set();
  for (const property of properties) {
    const choices = compatible(tokens, property);
    assert.ok(choices.length);
    for (const target of choices) {
      covered.add(target);
      const expected = tokens.get(target);
      for (const value of [
        expected,
        `var(${target})`,
        `var(${target}, ${expected})`,
      ]) {
        const result = checkValue(tokens, {
          property,
          role: "custom",
          target,
          value,
        });
        assert.equal(result.state, "match", `${property} · ${value}`);
      }
    }
  }
  assert.deepEqual(covered, new Set(tokens.keys()));
});

test("treat resources, strings and unsupported syntax as inert and continue with clear rules", () => {
  const source = [
    '@import url("https://example.invalid/?;}");',
    "@media (min-width:1px){table{border-radius:12px}}",
    '.card {background-color:url("https://example.invalid/;}.card{border-radius:4px}"); content:";}"; width:2em}',
    "table { border-radius: calc(6px + 6px); border-radius: 4px 8px; border-radius: var(--size, /*keep*/12px); }",
    "table { & .card {border-radius:4px} }",
    "table:is(.card,.table){border-radius: 4px}",
    'table { --x: "</textarea><img src=x>"; border-radius: 12px }',
    "table {border-radius: 12px",
  ].join("\n");
  const rules = inspect(source);
  assert.ok(rows(rules).length >= 8);
  assert.deepEqual(
    states(rules).filter((s) => s !== "unchecked"),
    ["fix"],
  );
  assert.equal(
    applyFixes(source, rules, all(rules)),
    source.replace('x>"; border-radius: 12px', 'x>"; border-radius: ' + table),
  );
});

test("malformed values, selectors and unclosed lexemes cannot produce edits", () => {
  for (const css of [
    "table{border-radius:var(--x,)}",
    "table{border-radius:12px !important !important;}",
    "table{border-radius:12/**/px}",
    "table {border-radius:12px color:red}",
    "table {border-radius:12px; /* }",
    'table {content:"; border-radius:12px;}',
    "table { --x:url(; border-radius:12px;}",
    "table, {border-radius:12px}",
    "table {border-radius:var(--emf-radius-table, var(--radius))}",
    "table {border-radius:inherit}",
    "table {border-radius:12px; border-radius:calc(2px}",
  ]) {
    const rules = inspect(css);
    assert.ok(states(rules).length);
    assert.ok(
      states(rules).every((state) => state === "unchecked"),
      css,
    );
    assert.equal(applyFixes(css, rules, all(rules)), css);
  }
  assert.deepEqual(inspect("/* only a comment */"), []);
});

test("generated tools share public examples, static links and localized controls", async () => {
  const { validator, validatorPreview } = await import("./validator.mjs");
  const { initValidator } = await import("./validator-ui.mjs");
  const { copy, words } = await import("./content.mjs");
  const { toolWords } = await import("./tools.mjs");
  assert.equal(typeof initValidator, "function");
  for (const [lang, tableName] of ["Table", "Таблица", "Кесте"].entries()) {
    const tr = (text) => text.split("|")[lang] || text;
    const t = Object.fromEntries(
      Object.entries({ ...copy, ...words, ...toolWords }).map(
        ([key, value]) => [key, tr(value)],
      ),
    );
    const section = (href, title, markup) =>
      `<section id="${href.split("#")[1]}">${markup}</section>`;
    const preview = validatorPreview({ tokens, tr, t, section });
    assert.ok(preview.includes(`>${tableName}</option>`));
    assert.ok(preview.includes('href="../validator/#table-radius"'));
    assert.doesNotMatch(preview, /<textarea/);
    const html = validator({ tokens, tr, t, section });
    assert.equal(html.match(/id="table-radius"/g)?.length, 1);
    assert.ok(html.includes(`>${tableName}</option>`));
    assert.ok(html.includes(table));
    assert.ok(html.includes(".panel { border-radius: 12px; }"));
    assert.doesNotMatch(
      html + preview,
      /undefined|\[object Object\]|<form|data-unsaved/,
    );
  }
});

test("a conflicting selector list never inherits the first component's label", () => {
  const [mixed, complex, unknown] = inspect(
    ".card, table {border-radius:4px} :is(table, .card) {border-radius:12px} .3 {border-radius:6px}",
    {
      roles: new Map([
        [0, "table"],
        [1, "table"],
        [2, "card"],
      ]),
    },
  );
  assert.equal(mixed.role, undefined);
  assert.equal(mixed.declarations[0].reason, "conflict");
  assert.equal(complex.declarations[0].reason, "syntax");
  assert.equal(unknown.declarations[0].state, "unchecked");
});

test("CSS whitespace does not include nonbreaking spaces in identifiers or dimensions", () => {
  const css =
    "table\u00a0{border-radius:12px} table{border-radius\u00a0:12px; border-radius:12px\u00a0}";
  assert.deepEqual(states(inspect(css)), [
    "unchecked",
    "unchecked",
    "unchecked",
  ]);
});

test("comment delimiters in unquoted URL tokens cannot merge component rules", () => {
  for (const url of [
    "url(/foo/*)",
    "UrL( /foo/* )",
    String.raw`URL(/foo\)/*)`,
  ]) {
    const css = `table{background-image:${url};border-radius:12px}.card{background-image:url(/foo/*/);border-radius:12px}`;
    const rules = inspect(css);
    assert.deepEqual(
      rules.map((r) => r.selector),
      ["table", ".card"],
    );
    assert.deepEqual(states(rules), ["unchecked", "fix", "unchecked", "match"]);
    assert.equal(
      applyFixes(css, rules, all(rules)),
      css.replace("12px", table),
    );
  }
});

test("hash and at-keyword tokens before parentheses cannot expose commented CSS", () => {
  for (const prefix of ["#", "@"]) {
    const css = `table{--x:${prefix}url(/*);border-radius:12px;}*/);border-radius:16px}`;
    const rules = inspect(css);
    assert.equal(applyFixes(css, rules, all(rules)), css);
    assert.deepEqual(states(rules), ["unchecked", "match"]);
  }
});
