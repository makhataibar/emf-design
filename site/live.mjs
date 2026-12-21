import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { copy as labels, skills } from "./content.mjs";
const baseline = process.argv.includes("--baseline");
const root = process.argv.includes("--live")
  ? "https://makhataibar.github.io/emf-design/"
  : `http://127.0.0.1:${process.env.SITE_PORT || 8314}/emf-design/`;
let stage = root;
let viewport;
async function call(path, body, method = body ? "POST" : "GET") {
  const response = await fetch(
    `http://127.0.0.1:${process.env.DRIVER_PORT || 9515}/session` + path,
    {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  const { value } = await response.json();
  if (!response.ok)
    throw Object.assign(Error(value.message), { kind: value.error });
  return value;
}
async function run(downloadPath) {
  const { sessionId } = await call("", {
    capabilities: {
      alwaysMatch: {
        browserName: "chrome",
        "goog:chromeOptions": { args: ["--headless", "--window-size=390,844"] },
      },
    },
  });
  const driver = (path, body) => call("/" + sessionId + path, body);
  const evaluate = (expression) =>
    driver("/execute/sync", { script: "return " + expression, args: [] });
  const key = (value) =>
    driver("/actions", {
      actions: [
        {
          type: "key",
          id: "kbd",
          actions: [
            { type: "keyDown", value },
            { type: "keyUp", value },
          ],
        },
      ],
    });
  try {
    const cdp = (cmd, params) => driver("/goog/cdp/execute", { cmd, params });
    await cdp("Browser.grantPermissions", {
      origin: new URL(root).origin,
      permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
    });
    await driver("/timeouts", { implicit: 3000 });
    const element = async (value) =>
      Object.values(
        await driver("/element", { using: "css selector", value }),
      )[0];
    const click = async (selector) =>
      driver("/element/" + (await element(selector)) + "/click", {});
    const enter = async (selector) => {
      await driver("/execute/sync", {
        script: "document.querySelector(arguments[0]).focus()",
        args: [selector],
      });
      await key("\uE007");
    };
    const copy = async (selector, expected) => {
      assert.ok(expected);
      await evaluate('navigator.clipboard.writeText("before copy")');
      await enter(selector);
      assert.equal(await evaluate("navigator.clipboard.readText()"), expected);
    };
    const visit = async (url) => {
      stage = url;
      await driver("/url", { url });
      const status = await evaluate(
        "performance.getEntriesByType('navigation')[0]?.responseStatus",
      );
      if (!status || status >= 500 || status === 429)
        throw Error("Navigation unavailable: " + status);
      assert.equal(status, 200);
      assert.equal(await driver("/url"), url);
    };
    const exec = (script, ...args) => driver("/execute/sync", { script, args });
    const field = (selector, value) =>
      exec(
        `
      const input=document.querySelector(arguments[0]);
      input.value=arguments[1];
      input.dispatchEvent(new Event("input",{bubbles:true}));
    `,
        selector,
        value,
      );
    for (const width of [390, 1360]) {
      viewport = width;
      await driver("/goog/cdp/execute", {
        cmd: "Emulation.setDeviceMetricsOverride",
        params: {
          width,
          height: width === 390 ? 844 : 960,
          deviceScaleFactor: 1,
          mobile: false,
        },
      });
      for (const lang of ["en", "ru", "kk"]) {
        for (const page of [
          "",
          "start",
          "claude",
          "chatgpt",
          "docs",
          "examples",
          "tokens",
          "prompts",
          "checklists",
          "validator",
        ]) {
          const url = root + lang + "/" + (page ? page + "/" : "");
          if (baseline && ["checklists", "validator"].includes(page)) continue;
          await visit(url);
          const ready = {
            validator: "[data-check-result][data-state]",
            checklists: '[data-ready="true"]',
            tokens: "[data-example-result][data-state]",
            examples: "[data-demo]:not([hidden])",
          }[page];
          if (ready && !baseline)
            await driver("/element", { using: "css selector", value: ready });
          assert.equal(await evaluate("document.documentElement.lang"), lang);
          assert.equal(await evaluate("innerWidth"), width);
          assert.ok(
            await evaluate(
              "document.documentElement.scrollWidth <= innerWidth",
            ),
          );
          if (page === "claude") {
            const install = await evaluate(
              'document.querySelector(".command code").textContent',
            );
            assert.match(
              install,
              /^claude plugin install emf-design --marketplace makhataibar\/emf-design#claude-v\d+\.\d+\.\d+$/,
            );
            await copy(".command button", install);
            if (!baseline && !process.argv.includes("--pre-chat")) {
              const local = (row) => row.split("|")[["en", "ru", "kk"].indexOf(lang)];
              const panel = 'document.querySelector("[data-ai-check]")';
              assert.equal(await evaluate(panel + "?.open"), false);
              await enter("[data-ai-check] summary");
              assert.equal(await evaluate(panel + ".open"), true);
              const text = await evaluate(panel + ".innerText");
              const version = install.split("#claude-v")[1];
              for (const value of [
                local(labels.aiNotice),
                local(labels.aiExample),
                local(labels.aiRetry).replace("{version}", version),
              ]) assert.ok(text.includes(value), value);
              assert.equal(await evaluate(panel + ".querySelector('mark code').innerText"),
                "--emf-radius-table: 16px;");
              const question = local(skills.find(([id]) => id === "tokens")[1]);
              await copy("[data-ai-check] button", "/emf-design:tokens " + question);
              assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
            }
          }
          if (page === "chatgpt") {
            assert.match(
              await evaluate("document.querySelector('main h1').textContent"),
              /ChatGPT/,
            );
            assert.ok(
              await evaluate(
                "document.querySelector('#demo').currentSrc.endsWith('/emf-design-1.1.mp4')",
              ),
            );
            assert.equal(
              await evaluate(
                "document.querySelector('#demo track[default]').srclang",
              ),
              lang,
            );
            assert.equal(
              await evaluate(
                "document.querySelector('#demo').textTracks.length",
              ),
              3,
            );
          }
        }
        const home = root + lang + "/";
        if (!baseline) {
          await visit(home + "tokens/");
          await element("[data-example-result][data-state]");
          await fieldChange("#example-role", "table");
          await enter("[data-validator] a");
          stage = home + "validator/#table-radius";
          assert.equal(await driver("/url"), home + "validator/#table-radius");
          await element('[data-check-result][data-state="fix"]');
          const css = [
            "/* synthetic */ .card { border-radius: 12px; }",
            "table { border-radius: 12px !important; }",
            ".image { background: url(/synthetic); content: '<em>test</em>'; }",
          ].join("\n");
          await field("#css-source", css);
          assert.deepEqual(
            await evaluate(
              "Array.from(document.querySelectorAll('[data-rules] [data-state]'), e=>e.dataset.state)",
            ),
            ["match", "fix", "unchecked", "unchecked"],
          );
          await click("[data-rule='1'] [data-fix]");
          const fixed = css.replace(
            "12px !important",
            "var(--emf-radius-table, 16px) !important",
          );
          assert.equal(
            await evaluate("document.querySelector('#css-output').textContent"),
            fixed,
          );
          await copy("[data-copy-css]", fixed);
          await field("#css-source", "");
          await visit(home + "examples/#filter");
          await element("#filter [data-demo]:not([hidden])");
          await enter("#filter [data-demo] a");
          stage = home + "checklists/#filter";
          assert.equal(await driver("/url"), home + "checklists/#filter");
          await element('[data-ready="true"]');
          const name = "QA-" + lang + "-" + width;
          const note = "#filter [data-step] textarea";
          await field("[data-run-name]", name);
          await fieldChange("#filter [data-step] select", "failed");
          await field(note, name + " ✓");
          await enter("[data-save]");
          assert.ok(
            await evaluate(`JSON.stringify(localStorage).includes("${name}")`),
          );
          await click('[data-mode="real"]');
          assert.ok(
            await evaluate(
              `document.querySelector("#filter [data-demo]").hidden && document.querySelector("${note}").value === "" && document.querySelector("#filter [data-step] select").value==="untested"`,
            ),
          );
          await enter("[data-report]");
          await click("[data-include]");
          assert.ok(
            !(
              await evaluate(
                "document.querySelector('dialog[open] pre').textContent",
              )
            ).includes(name),
          );
          await key("\uE00C");
          if (width === 390) await click(".hamb");
          await click("nav summary");
          const next = { en: "ru", ru: "kk", kk: "en" }[lang];
          await click('nav a[hreflang="' + next + '"]');
          stage = root + next + "/checklists/#filter";
          await element('[data-ready="true"]');
          assert.equal(await driver("/url"), stage);
          assert.equal(await evaluate("document.documentElement.lang"), next);
          await driver("/refresh", {});
          await element('[data-ready="true"]');
          await click(".lab-saved summary");
          await click("[data-list] button");
          assert.ok(
            await evaluate(
              `document.querySelector('[data-mode="practice"][aria-pressed="true"]') !== null && document.querySelector("#filter [data-step] select").value==="failed"`,
            ),
          );
          assert.equal(
            await evaluate(`document.querySelector("${note}").value`),
            name + " ✓",
          );
          await enter("[data-report]");
          for (const include of [false, true]) {
            if (include) await click("[data-include]");
            const report = await evaluate(
              "document.querySelector('dialog[open] pre').textContent",
            );
            assert.equal(report.includes(name + " ✓"), include);
            await copy("[data-copy-report]", report);
            const folder = mkdtempSync(join(downloadPath, "report-"));
            await cdp("Browser.setDownloadBehavior", {
              behavior: "allow",
              downloadPath: folder,
            });
            await click("[data-download]");
            let file;
            for (let i = 0; i < 50 && !file; i++) {
              await delay(100);
              file = readdirSync(folder).find((f) => f.endsWith(".txt"));
            }
            assert.ok(file, "Missing report");
            assert.match(file, /^emf-practice-/);
            assert.deepEqual(
              readFileSync(join(folder, file)),
              Buffer.from(report),
            );
          }
          await key("\uE00C");
          await click(".lab-saved summary");
          await click("[data-list] button:last-child");
          assert.ok((await driver("/alert/text")).includes(name));
          await driver("/alert/accept", {});
          assert.ok(
            await evaluate(
              `!JSON.stringify(localStorage).includes("${name}") && !document.querySelector("[data-list] button")`,
            ),
          );
        }
        console.log(
          root,
          lang,
          width,
          baseline ? "8 pages" : "10 pages + validator + checklist",
          "passed",
        );
      }
    }
    async function fieldChange(selector, value) {
      await exec(
        "const el=document.querySelector(arguments[0]);el.value=arguments[1];el.dispatchEvent(new Event('change',{bubbles:true}))",
        selector,
        value,
      );
    }
  } finally {
    await call("/" + sessionId, undefined, "DELETE");
  }
}
let dir;
try {
  dir = mkdtempSync(join(tmpdir(), "emf-live-"));
  await run(dir);
} catch (error) {
  const lines = error.stack
    ?.split("\n")
    .filter((line) => line.includes("site/live.mjs:"))
    .join(" ");
  console.error("EMF_STEP", viewport, stage, error.kind ?? error.code, lines);
  console.error(stage, error);
  process.exitCode =
    error.code === "ERR_ASSERTION" ||
    [
      "no such element",
      "element click intercepted",
      "javascript error",
      "no such alert",
      "element not interactable",
      "unexpected alert open",
    ].includes(error.kind)
      ? 1
      : 2;
} finally {
  if (dir) rmSync(dir, { recursive: true, force: true });
}
