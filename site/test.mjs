import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
const dir = "dist/emf-design";
const read = (file) => readFileSync(join(dir, file), "utf8");
const langs = ["en", "ru", "kk"];
for (const lang of langs)
  test(lang, () => {
    for (const page of [
      "",
      "start/",
      "claude/",
      "chatgpt/",
      "docs/",
      "examples/",
    ]) {
      const html = read(lang + "/" + page + "index.html");
      assert.ok(html.includes('lang="' + lang + '"'));
      assert.doesNotMatch(html, /undefined|localhost|figma\.com|\/Users\//);
      for (const l of langs)
        assert.ok(html.includes('href="/emf-design/' + l + "/" + page + '"'));
      for (const [, path, id] of html.matchAll(
        /(?:href|src)="\/emf-design\/([^"#]*)(?:#([^"]+))?"/g,
      )) {
        const file = path.endsWith("/") ? path + "index.html" : path;
        assert.ok(existsSync(join(dir, file)), file);
        if (id) assert.ok(read(file).includes('id="' + id + '"'), id);
      }
    }
    const docs = read(lang + "/docs/index.html");
    for (const skill of readdirSync("skills", { withFileTypes: true }).filter(
      (d) => d.isDirectory(),
    ))
      assert.ok(docs.includes('id="' + skill.name + '"'), skill.name);
    assert.ok(
      read(lang + "/claude/index.html").includes(
        readFileSync("INSTALL.md", "utf8")
          .split("```text\n")[1]
          .split("\n```")[0],
      ),
    );
    const video = read(lang + "/chatgpt/index.html");
    assert.ok(video.includes('srclang="' + lang + '" default'));
    assert.equal(video.match(/<track /g).length, 3);
    const cues = read(lang + ".vtt")
      .split("\n\n")
      .slice(1);
    assert.ok(cues.length >= 6);
    let last = "00:00:00.000";
    for (const cue of cues) {
      const [time, caption] = cue.split("\n");
      const [start, end] = time.split(" --> ");
      assert.ok(
        start >= last && end > start && end <= "00:01:01.000" && caption,
      );
      last = end;
    }
  });

import { runInNewContext } from "node:vm";
test("root respects a saved choice, browser order and English fallback", () => {
  for (const [saved, languages, expected] of [
    [null, ["fr", "kk-KZ", "ru"], "kk"],
    ["ru", ["en"], "ru"],
    ["invalid", ["fr"], "en"],
  ]) {
    let target;
    runInNewContext(read("language.js"), {
      document: { documentElement: { dataset: { root: "true" } } },
      navigator: { languages },
      localStorage: { getItem: () => saved },
      location: { replace: (url) => (target = url), search: "", hash: "" },
    });
    assert.equal(target, "./" + expected + "/");
  }
});
test("switching language follows the currently selected skill", () => {
  const location = { hash: "#designer" };
  const handlers = {};
  const link = { addEventListener() {} };
  runInNewContext(read("language.js"), {
    document: {
      documentElement: { dataset: {} },
      querySelectorAll: () => [link],
    },
    location,
    addEventListener: (name, fn) => (handlers[name] = fn),
  });
  location.hash = "#tokens";
  handlers.hashchange?.();
  assert.equal(link.hash, "#tokens");
});

test("the filter walkthrough links design, implementation and review", () => {
  for (const lang of langs)
    for (const skill of ["designer", "implement", "screenshot"])
      assert.ok(
        read(lang + "/examples/index.html").includes("/docs/#" + skill),
      );
});
