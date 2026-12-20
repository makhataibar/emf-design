// W3C WebDriver on the runner's local ChromeDriver. No npm dependencies.
import assert from "node:assert/strict";
const root = "http://127.0.0.1:8314/emf-design/";
async function call(path, body, method = body ? "POST" : "GET") {
  const response = await fetch("http://127.0.0.1:9515/session" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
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
    for (const page of [
      "docs/",
      "examples/",
      "start/",
      "claude/",
      "chatgpt/",
      "",
    ]) {
      await driver("/url", { url: home + page });
      assert.equal(await evaluate("document.documentElement.lang"), lang);
      assert.ok(
        await evaluate(
          "innerWidth <= 500 && document.documentElement.scrollWidth <= innerWidth",
        ),
        home + page,
      );
    }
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
    const signIn = { en: "Sign in", ru: "Войдите", kk: "жүйесіне кіріңіз" };
    const intro = await evaluate(
      'document.querySelector(".install").innerText.split("/plugin install")[0]',
    );
    assert.ok(
      intro.includes(signIn[lang]),
      lang + " should explain sign-in before the command with help collapsed",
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
  }
} finally {
  await call("/" + sessionId, undefined, "DELETE");
}
