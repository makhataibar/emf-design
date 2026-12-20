import assert from "node:assert/strict";

// Run these journeys in the same disposable profile as the existing site tests.
export async function testLabs({
  driver,
  exec,
  click,
  field,
  text,
  evaluate,
  lang,
  home,
  root,
  clipboard,
  key,
}) {
  const wait = (selector) =>
    driver("/element", { using: "css selector", value: selector });
  const ready = () => wait('[data-ready="true"]');
  const visible = (selector) =>
    exec(
      "return document.querySelector(arguments[0]).getClientRects().length>0",
      selector,
    );
  const choose = (selector, value) =>
    exec(
      "const node=document.querySelector(arguments[0]);node.value=arguments[1];node.dispatchEvent(new Event('change',{bubbles:true}))",
      selector,
      value,
    );
  const go = async (id) => {
    await click('.lab-links a[href="#' + id + '"]');
    await wait("#" + id + ":not([hidden])");
    assert.equal(await evaluate("document.activeElement.id"), id);
  };
  const mode = '[data-mode="real"]';
  const first = "#filter [data-step] select";
  const note = "#filter [data-step] textarea";
  const name = "[data-run-name]";
  const secret = "Local & private <em>✓</em>";
  const openReport = async () => {
    await click("[data-report]");
    assert.ok(await visible("[data-report-dialog] pre"));
  };
  await testValidator({
    driver,
    home,
    lang,
    wait,
    choose,
    exec,
    click,
    field,
    clipboard,
    text,
    evaluate,
  });
  await driver("/url", { url: home + "examples/#filter" });
  await wait("#filter [data-demo]:not([hidden])");
  await click('#filter [value="complete"]');
  assert.equal(
    await text("#filter tr[data-status]:not([hidden]) td"),
    "Meadow",
  );
  await click("#filter [data-demo] a");
  await ready();
  assert.equal(await driver("/url"), home + "checklists/#filter");
  await click('#filter [value="complete"]');
  assert.equal(
    await evaluate(
      "document.querySelectorAll('#filter tr[data-status]:not([hidden])').length",
    ),
    1,
  );
  await click("#filter [data-reset]");
  assert.equal(
    await evaluate(
      "document.querySelectorAll('#filter tr[data-status]:not([hidden])').length",
    ),
    2,
  );
  await choose("[data-set]", "pages");
  await click("#filter [data-next]");
  assert.equal(await text("#filter output"), "2 / 2");
  await click('#filter [value="draft"]');
  assert.equal(await text("#filter output"), "1 / 2");
  await choose("[data-set]", "only");
  await click('#filter [value="complete"]');
  assert.ok(await visible("[data-no-match]"));
  await click("[data-no-match] button");
  assert.ok(!(await visible("[data-no-match]")));
  await go("edit");
  await click("#edit [data-open]");
  await field("#edit textarea[rows='2']", "Changes");
  await field("#edit [data-name]", "");
  await click("#edit .lab-primary");
  assert.ok(await visible("#name-error"));
  assert.equal(
    await evaluate("document.activeElement.hasAttribute('data-name')"),
    true,
  );
  assert.equal(
    await evaluate("document.querySelector('#edit form textarea').value"),
    "Changes",
  );
  await field("#edit [data-name]", "Orchard East");
  await click("#edit .lab-primary");
  assert.equal(await text("#edit [data-project]"), "Orchard East");
  assert.ok(
    await evaluate('document.activeElement.matches("#edit [data-open]")'),
  );
  await click("#edit [data-open]");
  await field("#edit [data-name]", "Discard me");
  await click("#edit [data-cancel]");
  assert.equal(await text("#edit [data-project]"), "Orchard East");
  await go("responsive");
  await click("[data-narrow]");
  assert.ok(
    await evaluate(
      "((e)=>e.scrollWidth>e.clientWidth)(document.querySelector('#responsive .lab-table'))",
    ),
  );
  await click("#responsive [data-next]");
  await click("#responsive tr:not([hidden]) [data-view]");
  assert.match(await text("[data-detail]"), /Harbor/);
  await go("confirm");
  await click("#confirm [data-open]");
  await click("#confirm [data-cancel]");
  assert.ok(await visible("#confirm [data-open]"));
  await exec('document.querySelector("#confirm [data-open]").focus()');
  await key("\uE007");
  await key("\uE00C");
  assert.ok(
    await evaluate(
      '!document.querySelector("dialog[open]") && document.activeElement.matches("#confirm [data-open]")',
    ),
  );
  await go("filter");
  await field(name, "Release 1");
  assert.ok(await visible("#lab-privacy"));
  await choose(first, "failed");
  await field(note, secret);
  const privateCheck = () =>
    evaluate(
      `![location.href, JSON.stringify(sessionStorage),JSON.stringify(localStorage),...performance.getEntriesByType("resource").map(e=>e.name)].some(x=>decodeURIComponent(x).includes("Local & private"))`,
    );
  assert.ok(await privateCheck());
  await exec("window.confirm=()=>false");
  const alt = lang === "kk" ? "en" : "kk";
  await click('nav a[hreflang="' + alt + '"]');
  assert.equal(await driver("/url"), home + "checklists/#filter");
  await click("[data-save]");
  assert.ok(
    await evaluate("JSON.stringify(localStorage).includes('Local & private')"),
  );
  await click(mode);
  assert.ok(!(await visible("#filter [data-demo]")));
  assert.equal(
    await evaluate(
      "document.querySelector('#filter [data-step] select').value",
    ),
    "untested",
  );
  await field(name, "Release 1");
  await choose(first, "blocked");
  await click("[data-save]");
  await openReport();
  assert.ok(!(await text("dialog[open] pre")).includes("Local & private"));
  await click("[data-close]");
  await click('nav a[hreflang="' + alt + '"]');
  await ready();
  assert.equal(await driver("/url"), root + alt + "/checklists/#filter");
  assert.equal(
    await evaluate("document.querySelectorAll('[data-list] .lab-row').length"),
    2,
  );
  await click(".lab-saved summary");
  const index = await evaluate(
    "Array.from(document.querySelectorAll('[data-list] span')).findIndex(s=>s.textContent.includes(document.querySelector('[data-mode=practice]').textContent))",
  );
  assert.ok(index >= 0);
  await click("[data-list] .lab-row:nth-child(" + (index + 1) + ") button");
  assert.equal(
    await evaluate(
      "document.querySelector('#filter [data-step] textarea').value",
    ),
    secret,
  );
  await clipboard();
  await openReport();
  assert.ok(!(await text("dialog[open] pre")).includes("Local & private"));
  await click("[data-include]");
  const report = await text("dialog[open] pre");
  assert.ok(report.includes(secret));
  assert.equal(
    await evaluate("document.querySelector('dialog[open] pre em')"),
    null,
  );
  await click("[data-copy-report]");
  assert.equal(await evaluate("window.copied"), report);
  await exec(
    "URL.createObjectURL=blob=>{blob.text().then(s=>window.downloaded=s);return 'blob:test'};HTMLAnchorElement.prototype.click=function(){}",
  );
  await click("[data-download]");
  assert.equal(await evaluate("window.downloaded"), report);
  await exec("navigator.clipboard.writeText=async()=>{throw Error('Denied')}");
  await click("[data-copy-report]");
  assert.ok((await evaluate("getSelection().toString()")).includes(secret));
  await click("[data-close]");
  await click(".lab-saved summary");
  await exec("window.confirm=()=>true");
  await click(
    "[data-list] .lab-row:nth-child(" + (index + 1) + ") button:last-child",
  );
  assert.equal(
    await evaluate("document.querySelectorAll('[data-list] .lab-row').length"),
    1,
  );
  await click("[data-list] button");
  assert.ok(
    await evaluate(
      'document.querySelector("#filter [data-step] select").value==="blocked"',
    ),
  );
  await click(".lab-saved summary");
  await click("[data-clear-runs]");
  assert.ok(await privateCheck());
  await exec("Storage.prototype.setItem=()=>{throw Error('Full')}");
  await field(name, "Last try");
  await field(note, "still here");
  await click("[data-save]");
  assert.ok(
    await evaluate(
      "document.querySelector('[data-status]').textContent===JSON.parse(document.querySelector('#checklist-run').dataset.words).error",
    ),
  );
  await openReport();
  await click("[data-include]");
  assert.ok((await text("dialog[open] pre")).includes("still here"));
  console.log(
    lang,
    "practice, named runs, language change, report, privacy and save failure passed",
  );
}
async function testValidator({
  driver,
  home,
  lang,
  wait,
  choose,
  exec,
  click,
  field,
  clipboard,
  text,
  evaluate,
}) {
  const state = (selector) =>
    exec("return document.querySelector(arguments[0]).dataset.state", selector);
  await driver("/url", { url: home + "tokens/" });
  await wait("[data-example-result][data-state]");
  assert.equal(await state("[data-example-result]"), "match");
  await choose("#example-role", "table");
  assert.equal(await state("[data-example-result]"), "fix");
  await click("[data-validator] a");
  await wait("[data-check-result][data-state]");
  assert.equal(await driver("/url"), home + "validator/#table-radius");
  assert.equal(await state("[data-check-result]"), "fix");
  await field("#check-value", "var(--emf-radius-table, 16px)");
  assert.equal(await state("[data-check-result]"), "match");
  await field("#check-value", "var(--emf-radius-table, 12px)");
  assert.equal(await state("[data-check-result]"), "fix");
  await choose("#check-property", "gap");
  await field("#check-value", "16px");
  assert.equal(await state("[data-check-result]"), "review");
  await choose("#check-target", "--emf-spacing-unit");
  assert.equal(await state("[data-check-result]"), "fix");
  await clipboard();
  const css = [
    "/* local-qa-491 */ .card { border-radius: 12px; }",
    "table { border-radius: 12px !important; }",
    ".panel { border-radius: 12px; }",
    ".image { background: url(/local-qa-491); content: '<em>hello</em>'; }",
  ].join("\n");
  await field("#css-source", css);
  assert.equal(await text("#css-output"), css);
  assert.deepEqual(
    await evaluate(
      "Array.from(document.querySelectorAll('[data-rules] [data-state]'), e=>e.dataset.state)",
    ),
    ["match", "fix", "review", "unchecked", "unchecked"],
  );
  await choose("[data-rule='2'] [data-role]", "table");
  assert.equal(await state("[data-rule='2'] [data-state]"), "fix");
  await click("[data-rules] [data-copy-fix]");
  assert.equal(
    await evaluate("window.copied"),
    "border-radius: var(--emf-radius-table, 16px) !important;",
  );
  await click("[data-rule='1'] [data-fix]");
  const corrected = css.replace(
    "12px !important",
    "var(--emf-radius-table, 16px) !important",
  );
  await click("[data-copy-css]");
  assert.equal(await evaluate("window.copied"), corrected);
  assert.equal(await text("#css-output"), corrected);
  assert.ok(
    await evaluate(
      "!document.querySelector('[data-validator] em') && ![location.href,JSON.stringify(localStorage),JSON.stringify(sessionStorage),...performance.getEntriesByType('resource').map(e=>e.name)].some(x=>x.includes('local-qa-491'))",
    ),
  );
  await exec("navigator.clipboard.writeText=async()=>{throw Error('Denied')}");
  await click("[data-copy-css]");
  assert.equal(await evaluate("getSelection().toString()"), corrected);
  await field("#css-source", "table {border-radius:0;}");
  assert.equal(await text("#css-output"), "table {border-radius:0;}");
  assert.ok(
    !(await evaluate("document.querySelector('[data-fix]:checked') !== null")),
  );
  await exec("window.confirm=()=>false");
  await click('nav a[hreflang="' + (lang === "en" ? "kk" : "en") + '"]');
  assert.equal(await driver("/url"), home + "validator/#table-radius");
  console.log(
    lang,
    "CSS preview, guided checks, selected edits, privacy and copy fallback passed",
  );
}
