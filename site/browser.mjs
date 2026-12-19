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
    console.log(lang, "mobile and keyboard passed");
  }
} finally {
  await call("/" + sessionId, undefined, "DELETE");
}
