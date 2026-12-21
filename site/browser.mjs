// W3C WebDriver on the runner's local ChromeDriver. No npm dependencies.
import { mkdirSync, writeFileSync } from "node:fs";
import { testLabs } from "./labs.browser.mjs";
import assert from "node:assert/strict";
const root = `http://127.0.0.1:${process.env.SITE_PORT || 8314}/emf-design/`;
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
  if (!response.ok) throw Error(value.message);
  return value;
}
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
  for (const lang of ["en", "ru", "kk"]) {
    const home = root + lang + "/";
    await driver("/url", { url: home });
    for (
      let i = 0;
      i < 10 && !(await evaluate('document.activeElement.matches(".button")'));
      i++
    )
      await key("\uE004");
    assert.ok(
      await evaluate(
        'document.activeElement.matches(".button:focus-visible") && getComputedStyle(document.activeElement).outlineStyle !== "none"',
      ),
    );
    await key("\uE007");
    assert.equal(await driver("/url"), home + "start/");
    // Exercise search in another language, including keyboard selection.
    await driver("/timeouts", { implicit: 5000 });
    await driver("/element", {
      using: "css selector",
      value: "label:not([hidden]) > input[type=search]",
    });
    const button = await driver("/element", {
      using: "css selector",
      value: ".toggle",
    });
    await driver("/element/" + Object.values(button)[0] + "/click", {});
    assert.ok(
      await evaluate('document.activeElement.matches("input[type=search]")'),
    );
    for (const ch of "table radius") await key(ch);
    assert.equal(
      await evaluate('document.querySelector("#results a").href'),
      home + "docs/#tokens",
    );
    await key("\uE015"); // ArrowDown
    await key("\uE007");
    assert.equal(await driver("/url"), home + "docs/#tokens");
    // Follow a task link using the keyboard, then switch languages during setup.
    await driver("/url", { url: home + "examples/#filter" });
    await evaluate('document.querySelector("#filter .install-link").focus()');
    await key("\uE007");
    assert.equal(await driver("/url"), home + "claude/#from-filter");
    const terminal = { en: "terminal", ru: "терминал", kk: "терминал" };
    const intro = await evaluate(
      'document.querySelector(".install").innerText.split("claude plugin install")[0]',
    );
    assert.ok(
      intro.toLowerCase().includes(terminal[lang]) && intro.includes("2.1.292"),
      lang +
        " should explain the terminal and shortcut version before the command with help collapsed",
    );
    await key("\uE004");
    assert.ok(
      await evaluate('document.activeElement.matches(".help summary")'),
      "Entry from an example should start tabbing at setup",
    );
    const next = { en: "kk", kk: "ru", ru: "en" }[lang];
    const nextHome = root + next + "/";
    const switcher = `nav a[hreflang="${next}"]`;
    assert.equal(
      await evaluate(`document.querySelector('${switcher}').href`),
      nextHome + "claude/#from-filter",
    );
    await driver("/url", { url: nextHome + "claude/#from-filter" });
    assert.equal(
      await evaluate('document.querySelector("[data-return]").href'),
      nextHome + "examples/#filter",
    );
    await evaluate('document.querySelector("[data-return]").focus()');
    await key("\uE007");
    assert.equal(await driver("/url"), nextHome + "examples/#filter");

    for (const [route, selector, id] of [
      ["", ".hero .install-link", "home"],
      ["docs/#tokens", "#tokens .install-link", "tokens"],
      ["examples/#filter", "#filter .install-link", "filter"],
    ]) {
      await driver("/url", { url: home + route });
      await evaluate('document.querySelector("' + selector + '").click()');
      assert.equal(await driver("/url"), home + "claude/#from-" + id);
      assert.equal(
        await evaluate('document.querySelector("[data-return]").href'),
        home + route,
      );
      await evaluate('document.querySelector("[data-return]").click()');
      assert.equal(await driver("/url"), home + route);
    }

    // Unknown fragments must never become arbitrary return URLs.
    await driver("/url", { url: home + "claude/#from-//example.org" });
    assert.equal(
      await evaluate('document.querySelector("[data-return]").href'),
      home + "examples/",
    );
    await evaluate('document.querySelectorAll(".help summary")[1].focus()');
    await key("\uE007");
    assert.equal(
      await evaluate(
        'document.querySelectorAll(".help[open] .command").length',
      ),
      2,
    );
    assert.ok(
      await evaluate("document.documentElement.scrollWidth <= innerWidth"),
    );
    // Stub the clipboard so the runner can exercise both paths without OS access.
    await evaluate(
      'Object.defineProperty(navigator, "clipboard", {value:{writeText: async text => {window.copied = text}}}) && true',
    );
    const check = 'document.querySelector("[data-ai-check]")';
    assert.equal(await evaluate(check + ".open"), false);
    await evaluate(check + ".querySelector('summary').focus()");
    await key("\uE007");
    assert.equal(await evaluate(check + ".open"), true);
    await evaluate(check + ".querySelector('button').focus()");
    await key("\uE007");
    assert.match(await evaluate("window.copied"), /^\/emf-design:tokens /);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
    for (let i = 0; i < 4; i++) {
      const box = `document.querySelectorAll(".command")[${i}]`;
      await evaluate(`${box}.querySelector("button").focus()`);
      await key("\uE007");
      assert.equal(
        await evaluate("window.copied"),
        await evaluate(`${box}.querySelector("code").textContent`),
      );
    }
    await evaluate(
      '(navigator.clipboard.writeText = async () => {throw Error("Denied")}, true)',
    );
    await key("\uE007");
    assert.equal(
      await evaluate("getSelection().toString()"),
      await evaluate("window.copied"),
    );
    assert.ok(
      await evaluate(
        'Array.from(document.querySelectorAll("[role=status]")).some(el=>el.textContent)',
      ),
    );
    await evaluate('document.querySelector(".command button").focus()');
    await key("\uE007");
    assert.equal(
      await evaluate(
        'Array.from(document.querySelectorAll("[role=status]")).filter(el=>el.textContent).length',
      ),
      1,
      "Only the current selected command should have a manual copy notice",
    );
    console.log(
      lang,
      "mobile, keyboard, search, task return and clipboard passed",
    );

    await driver("/url", { url: home + "tokens/" });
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
    const click = (selector) =>
      exec("document.querySelector(arguments[0]).click()", selector);
    const text = (selector) =>
      exec("return document.querySelector(arguments[0]).textContent", selector);
    assert.ok(
      await evaluate('!!document.getElementById("token-radius-table")'),
      "table token is available",
    );
    await driver("/element", {
      using: "css selector",
      value: ".tool-controls:not([hidden])",
    });
    await field("#token-filter", "16px");
    assert.equal(
      await evaluate(
        'document.querySelectorAll(".token-grid section:not([hidden])").length',
      ),
      1,
    );
    const clipboard = () =>
      exec(`Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
      writeText: async (text)=> {window.copied=text}
    }})`);
    await clipboard();
    for (const [i, expected] of [
      "16px",
      "var(--emf-radius-table, 16px)",
      "--emf-radius-table: 16px;",
    ].entries()) {
      await exec(
        'document.querySelector("#format").selectedIndex=arguments[0]; document.querySelector("#format").dispatchEvent(new Event("change"))',
        i,
      );
      assert.equal(
        await text("#token-radius-table .snippet code:not([hidden])"),
        expected,
      );
      await click("#token-radius-table button");
      assert.equal(await evaluate("window.copied"), expected);
    }
    await exec("location.hash='token-color-primary'");
    await driver("/element", {
      using: "css selector",
      value: "#token-color-primary:not([hidden])",
    });
    assert.equal(
      await evaluate('document.querySelector("#token-filter").value'),
      "",
    );

    // Keyboard search must reveal a token even if the local filter hid it.
    await field("#token-filter", "16px");
    await click(".toggle");
    await field("#links input", "--emf-color-primary");
    await key("\uE007");
    assert.ok(
      await evaluate(
        "document.activeElement.matches('#token-color-primary:not([hidden])')",
      ),
    );
    await field("#token-filter", "16px");
    await click(".toggle");
    await field("#links input", "--emf-color-success");
    await key("\uE007");
    await driver("/element", {
      using: "css selector",
      value: "#token-color-success:not([hidden])",
    });
    const keyboardFocus = await evaluate("document.activeElement.id");

    await driver("/url", { url: home + "prompts/" });
    assert.equal(
      await evaluate(
        'getComputedStyle(document.querySelector(".prompt-pair .expected")).display',
      ),
      "block",
      "Example results should stay in paragraph flow",
    );
    await field("#prompt-analyst-template input", "Unsaved");
    await click(`nav a[hreflang="${lang}"]`);
    assert.equal(keyboardFocus, "token-color-success");
    const analystInput =
      'document.querySelector("#prompt-analyst-template input").value';
    assert.equal(await evaluate(analystInput), "Unsaved");
    await exec("window.confirm=()=>true");
    const targetLang = lang === "en" ? "ru" : "en";
    await click(`nav a[hreflang="${targetLang}"]`);
    assert.equal(await driver("/url"), root + targetLang + "/prompts/");
    await driver("/back", {});
    assert.equal(await evaluate(analystInput), "");
    assert.ok(
      await evaluate(
        'document.querySelector("#prompt-analyst-template .live").hidden',
      ),
    );
    await driver("/url", { url: home + "prompts/#prompt-analyst-template" });
    const edit = "#prompt-analyst-template";
    const before = await text(edit + " [data-original]");
    const value = "<em>Local & private $&</em>";
    await clipboard();
    // Exercise every localized template with distinct fields, including literal brackets.
    const completed = await exec(`
      return [...document.querySelectorAll(".editor")].map(editor=>{
        const fields = [...editor.querySelectorAll("input")];
        fields.forEach((field,i)=>field.value="Project ["+i+"]");
        fields.at(-1).dispatchEvent(new Event("input",{bubbles:true}));
        const preview=editor.querySelector("[data-preview]").textContent;
        const valid=fields.length>=2 && fields.every(field=>preview.includes(field.value));
        editor.querySelector("[data-clear]").click();
        return valid && fields.every(field=>!field.value) && editor.querySelector(".live").hidden;
      });
    `);
    assert.deepEqual(completed, Array(6).fill(true));
    await exec(
      "document.querySelector('#prompt-analyst-template input').focus()",
    );
    await key("A");
    assert.ok(
      await evaluate(
        "document.activeElement.matches('.editor input:focus-visible')",
      ),
    );
    await exec(
      `document.activeElement.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true,bubbles:true}))`,
    );
    assert.ok(
      await evaluate("document.activeElement.matches('.editor input')"),
    );
    await field(edit + " input", value);
    const preview = await text(edit + " [data-preview]");
    assert.ok(preview.includes(value));
    assert.equal(
      await evaluate('document.querySelector("#links input").value'),
      "",
    );
    assert.equal(
      await evaluate("document.querySelectorAll('[data-preview] em').length"),
      0,
    );
    await click(edit + " [data-original] + button");
    assert.equal(await evaluate("window.copied"), before);
    await click(edit + " [data-preview] + button");
    assert.equal(await evaluate("window.copied"), preview);
    assert.ok(
      await evaluate(
        `![location.href,JSON.stringify(localStorage),JSON.stringify(sessionStorage),...performance.getEntriesByType('resource').map(x=>x.name)].some(s=>decodeURIComponent(s).includes("Local & private"))`,
      ),
    );
    await exec(
      "navigator.clipboard.writeText=async()=>{throw Error('Denied')}",
    );
    await click(edit + " [data-preview] + button");
    assert.equal(await evaluate("getSelection().toString()"), preview);
    const alt = lang === "kk" ? "ru" : "kk";
    await exec("window.confirm=()=>false");
    await click(`nav a[hreflang="${alt}"]`);
    assert.equal(
      await driver("/url"),
      home + "prompts/#prompt-analyst-template",
    );
    await click(edit + " [data-clear]");
    assert.equal(await text(edit + " [data-preview]"), before);
    assert.equal(
      await evaluate(
        'document.querySelector("#prompt-analyst-template input").value',
      ),
      "",
    );
    await click(`nav a[hreflang="${alt}"]`);
    assert.equal(
      await driver("/url"),
      root + alt + "/prompts/#prompt-analyst-template",
    );
    assert.ok(
      await evaluate("document.documentElement.scrollWidth<=innerWidth"),
    );
    console.log(
      lang,
      "token filtering, copy, templates, privacy and language passed",
    );
    await testLabs({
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
    });
  }
  // The templates and all CSS formats must still be readable without scripts.
  await driver("/goog/cdp/execute", {
    cmd: "Emulation.setScriptExecutionDisabled",
    params: { value: true },
  });
  for (const path of ["prompts", "tokens"]) {
    await driver("/url", { url: root + "en/" + path + "/" });
    const nodes = await driver("/elements", {
      using: "css selector",
      value: path === "prompts" ? "[data-original]" : ".snippet code",
    });
    assert.equal(nodes.length, path === "prompts" ? 6 : 93);
    const first = Object.values(nodes[0])[0];
    assert.ok((await driver("/element/" + first + "/text")).trim());
  }
  await driver("/goog/cdp/execute", {
    cmd: "Emulation.setScriptExecutionDisabled",
    params: { value: false },
  });
  // Use an exact viewport. Desktop Chrome can clamp small window sizes.
  mkdirSync("dist/review", { recursive: true });
  for (const width of [390, 1360]) {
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
        await driver("/url", { url });
        const ready = {
          validator: "[data-check-result][data-state]",
          checklists: '[data-ready="true"]',
          tokens: "[data-example-result][data-state]",
          examples: "[data-demo]:not([hidden])",
        }[page];
        if (ready)
          await driver("/element", { using: "css selector", value: ready });
        assert.equal(await evaluate("document.documentElement.lang"), lang);
        assert.equal(await evaluate("innerWidth"), width);
        assert.ok(
          await evaluate("document.documentElement.scrollWidth <= innerWidth"),
          url + " at " + width,
        );
        if (
          [
            "",
            "tokens",
            "prompts",
            "claude",
            "checklists",
            "validator",
          ].includes(page)
        ) {
          if (page)
            await driver("/element", {
              using: "css selector",
              value: "#links label:not([hidden])",
            });
          writeFileSync(
            `dist/review/${lang}-${page || "home"}-${width}.png`,
            Buffer.from(await driver("/screenshot"), "base64"),
          );
          if (page === "checklists" || page === "validator") {
            const example = page === "checklists" ? "#filter" : "[data-rules]";
            await evaluate(
              `document.querySelector("${example}").scrollIntoView()`,
            );
            writeFileSync(
              `dist/review/${lang}-${page}-detail-${width}.png`,
              Buffer.from(await driver("/screenshot"), "base64"),
            );
          }
        }
      }
    }
    console.log("30 layouts at", width, "passed");
  }
} finally {
  await call("/" + sessionId, undefined, "DELETE");
}
