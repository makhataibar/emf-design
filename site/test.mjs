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

test("all language versions share routes with self canonicals and translated metadata", () => {
  const titles = new Set(),
    descriptions = new Set();
  for (const lang of langs)
    for (const route of [
      "",
      "docs/",
      "start/",
      "examples/",
      "claude/",
      "chatgpt/",
    ]) {
      const html = read(lang + "/" + route + "index.html");
      const origin = "https://makhataibar.github.io/emf-design/";
      assert.ok(
        html.includes(
          `<link rel="canonical" href="${origin}${lang}/${route}">`,
        ),
      );
      for (const l of langs)
        assert.ok(
          html.includes(
            `<link rel="alternate" hreflang="${l}" href="${origin}${l}/${route}">`,
          ),
        );
      titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
      descriptions.add(
        html.match(/<meta name="description" content="([^"]+)"/)[1],
      );
      assert.equal(html.includes('type="search"'), !!route);
      if (!route) assert.equal(html.match(/<table>/g).length, 3);
    }
  assert.equal(titles.size, 18);
  assert.equal(descriptions.size, 18);
});
test("cross-language search returns each section once with local text and valid targets", async () => {
  const { search } = await import("../dist/emf-design/search.mjs");
  for (const l of langs) {
    for (const term of [
      "table radius",
      "радиус углов",
      "бұрышының радиусы",
      "--emf-radius-table",
    ]) {
      const results = search(term, l);
      assert.equal(results[0].href, "docs/#tokens");
      assert.equal(new Set(results.map((r) => r.href)).size, results.length);
      assert.equal(
        results[0].title,
        { en: "Design tokens", ru: "Дизайн-токены", kk: "Дизайн токендері" }[l],
      );
    }
    for (const [term, target] of [
      ["Orchard East", "examples/#edit"],
      ["/plugin marketplace add", "claude/"],
      ["checkboxes", "examples/#filter"],
      ["border-radius: var", "docs/#tokens"],
    ]) {
      assert.ok(
        search(term, l).some((r) => r.href === target),
        term,
      );
    }
    assert.deepEqual(search("___no-match", l), []);
  }
});

test("each indexed destination exists and has content in every language", async () => {
  const { default: index } = await import("../dist/emf-design/index.mjs");
  for (const [href, translations] of Object.entries(index)) {
    const [route, anchor] = href.split("#");
    for (const lang of langs) {
      const html = read(lang + "/" + route + "index.html");
      if (anchor) assert.ok(html.includes('id="' + anchor + '"'), href);
      assert.ok(
        translations[lang].title && translations[lang].text,
        lang + href,
      );
    }
  }
});

test("each localized install guide offers one stable command, two independent fallback commands and a self-check", () => {
  const [add, install] = readFileSync("INSTALL.md", "utf8")
    .split("```text\n")[1]
    .split("\n```")[0]
    .split("\n");
  const source = add.split(" ").at(-1);
  const tag = source.split("#")[1];
  const quick = "/plugin install emf-design --marketplace " + source;
  const prompts = new Set();
  for (const lang of langs) {
    const html = read(lang + "/claude/index.html");
    const commands = Array.from(
      html.matchAll(/<code>([^<]+)<\/code><button data-copy/g),
      (m) => m[1],
    );
    assert.deepEqual(commands.slice(0, 3), [quick, add, install]);
    const sourceLink =
      'href="https://github.com/makhataibar/emf-design/tree/' +
      tag +
      '/claude"';
    assert.ok(
      html.includes(sourceLink) &&
        html.indexOf(sourceLink) < html.indexOf(quick),
    );
    assert.ok(html.includes("https://code.claude.com/docs/en/quickstart"));
    assert.match(
      html,
      /<details[^>]*>\s*<summary>[^<]+[\s\S]*?\/plugin marketplace add [^<]+<\/code>[\s\S]*?\/plugin install emf-design@emf-design<\/code>[\s\S]*?<\/details>/,
    );
    assert.ok(html.includes("<code>/plugin</code>"));
    assert.ok(html.includes("--emf-radius-table: 16px;"));
    assert.ok(html.includes("/reload-plugins"));
    assert.match(commands[3], /^\/emf-design:tokens .+\?$/);
    prompts.add(commands[3]);
    assert.doesNotMatch(read(lang + "/chatgpt/index.html"), /\/plugin install/);
  }
  assert.equal(prompts.size, 3);
});

test("every install link maps to the matching local task and keeps the platform selector", () => {
  for (const lang of langs) {
    const base = "/emf-design/" + lang + "/";
    const guide = read(lang + "/claude/index.html");
    const home = read(lang + "/index.html");
    assert.ok(home.includes('href="' + base + 'start/"'));
    assert.ok(guide.includes('data-return href="' + base + 'examples/"'));
    for (const [route, ids] of [
      ["", ["home"]],
      [
        "docs/",
        [
          "tokens",
          "designer",
          "emf-design",
          "analyst",
          "implement",
          "screenshot",
          "flow",
          "roles",
          "skills",
        ],
      ],
      ["examples/", ["filter", "edit"]],
    ]) {
      const page = read(lang + "/" + route + "index.html");
      for (const id of ids) {
        const target = base + route + (route ? "#" + id : "");
        const path = base + "claude/#from-" + id;
        const part = route
          ? page.split('id="' + id + '">')[1].split("</section>")[0]
          : page;
        assert.ok(part.includes('href="' + path + '"'), path);
        assert.ok(
          guide.includes('id="from-' + id + '" href="' + target + '"'),
          target,
        );
      }
    }
  }
});
