import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
const dir = "dist/emf-design";
const read = (file) => readFileSync(join(dir, file), "utf8");
const langs = ["en", "ru", "kk"];
test("all three languages link to the official listings and keep the local guides", () => {
  const listings = {
    claude: "https://claude.ai/plugins/id/671776d1-7d80-4163-9ddb-e6b15aca5fbf%40anthropic-plugin-directory?via=directory",
    chatgpt: "https://chatgpt.com/plugins/plugin_asdk_app_6b250fbaa5cc819193ed12e9e3356428",
  };
  for (const [platform, url] of Object.entries(listings)) {
    for (const lang of langs) {
      const start = read(lang + "/start/index.html").split("</aside>")[1];
      const guide = read(lang + "/" + platform + "/index.html");
      for (const page of [start, guide]) {
        assert.ok(page.includes('href="' + url + '"'), lang + " " + platform + " listing");
      }
      assert.ok(start.includes('href="/emf-design/' + lang + "/" + platform + '/"'));
    }
    assert.ok(readFileSync("README.md", "utf8").includes("](" + url + ")"));
  }
});

for (const lang of langs)
  test(lang, () => {
    for (const page of [
      "",
      "start/",
      "claude/",
      "chatgpt/",
      "prompts/",
      "validator/",
      "checklists/",
      "tokens/",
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
      "prompts/",
      "validator/",
      "checklists/",
      "tokens/",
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
  assert.equal(titles.size, 30);
  assert.equal(descriptions.size, 30);
});
test("cross-language search returns each section once with local text and valid targets", async () => {
  const { search } = await import("../dist/emf-design/search.mjs");
  for (const l of langs) {
    for (const term of ["table radius", "радиус углов", "бұрышының радиусы"]) {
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
      ["claude plugin marketplace add", "claude/"],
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
  const { version } = JSON.parse(
    readFileSync("claude/.claude-plugin/plugin.json"),
  );
  const tag = "claude-v" + version;
  const source = "makhataibar/emf-design#" + tag;
  const quick = "claude plugin install emf-design --marketplace " + source;
  const expected = [
    quick,
    "claude plugin marketplace add " + source,
    "claude plugin install emf-design@emf-design",
    "claude plugin list",
  ];
  const guide = readFileSync("INSTALL.md", "utf8");
  for (const cmd of expected) assert.ok(guide.split("\n").includes(cmd), cmd);
  assert.ok(guide.includes("2.1.292"));
  for (const lang of langs) {
    const html = read(lang + "/claude/index.html");
    const commands = Array.from(
      html.matchAll(/<code>([^<]+)<\/code><button data-copy/g),
      (m) => m[1],
    );
    assert.deepEqual(commands, expected);
    for (const cmd of expected)
      assert.ok(
        html
          .split('data-copy hidden aria-label="')
          .some((label) => label.split('"')[0].endsWith(" — " + cmd)),
        cmd,
      );

    const sourceLink =
      'href="https://github.com/makhataibar/emf-design/tree/' +
      tag +
      '/claude"';
    assert.ok(
      html.includes(sourceLink) &&
        html.indexOf(sourceLink) < html.indexOf(quick),
    );
    assert.ok(html.includes("https://code.claude.com/docs/en/quickstart"));
    const fallback = html.match(/<details class="help">[^]*?<\/details>/g)[1];
    assert.ok(fallback.includes(expected[1]) && fallback.includes(expected[2]));
    const setup = html.split(quick)[0];
    assert.ok(setup.includes("2.1.292"));
    const step = html.split("<h2><span>2</span>")[1];
    assert.ok(step.includes("EMF Design " + version));
    assert.ok(step.includes("emf-design@emf-design"));
    assert.ok(step.includes("claude plugin enable emf-design@emf-design"));
    assert.doesNotMatch(
      html,
      /\/plugin |\/reload-plugins|2\.1\.275/,
    );
    const optional = step.match(/<details class="help" data-ai-check>[^]*?<\/details>/)?.[0];
    assert.ok(optional && step.indexOf(optional) > step.indexOf("claude plugin enable"));
    assert.ok(!html.replace(optional, "").includes("/emf-design:tokens"));
    const example = { en: "Example answer", ru: "Пример ответа", kk: "Жауап үлгісі" };
    assert.ok(optional.includes("<strong>" + example[lang] + "</strong>"));
    assert.ok(optional.includes("/emf-design:tokens "));
    assert.ok(optional.includes("<mark><code>--emf-radius-table: 16px;</code></mark>"));
    assert.ok(optional.includes("EMF Design " + version));
    assert.ok(!read(lang + "/chatgpt/index.html").includes(quick));
  }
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

test("the explorer offers three exact CSS formats for every public token", async () => {
  const css = readFileSync("skills/designer/references/variables.css", "utf8");
  const entries = [...css.matchAll(/(--emf-[\w-]+): ([^;]+);/g)];
  assert.equal(entries.length, 31);
  const { search } = await import("../dist/emf-design/search.mjs");
  for (const lang of langs) {
    const path = lang + "/tokens/index.html";
    assert.ok(existsSync(join(dir, path)), path);
    const html = read(path);
    assert.equal(html.match(/<section [^>]*id="token-[\w-]+"/g)?.length, 31);
    for (const [declaration, name, value] of entries) {
      const id = "token-" + name.slice(6);
      const row = html.split('id="' + id + '"')[1]?.split("</section>")[0];
      assert.ok(row, id);
      for (const snippet of [value, `var(${name}, ${value})`, declaration])
        assert.ok(row.includes(">" + snippet + "</code>"), snippet);
      assert.equal(search(name, lang)[0]?.href, "tokens/#" + id);
      for (const css of [declaration, `var(${name}, ${value})`])
        assert.ok(
          search(css, lang).some((hit) => hit.href === "tokens/#" + id),
          css,
        );
    }
  }
});

test("each skill has a standalone example and a static, editable template", async () => {
  const { default: index } = await import("../dist/emf-design/index.mjs");
  for (const lang of langs) {
    const path = lang + "/prompts/index.html";
    assert.ok(existsSync(join(dir, path)), path);
    const html = read(path);
    assert.equal(html.match(/id="prompt-[\w-]+"/g)?.length, 12);
    assert.doesNotMatch(html, /<form|type="file"/);
    for (const skill of [
      "emf-design",
      "analyst",
      "designer",
      "implement",
      "tokens",
      "screenshot",
    ]) {
      const key = "prompts/#prompt-" + skill;
      const example = index[key + "-example"][lang];
      const template = index[key + "-template"][lang];
      assert.ok(
        example.text.length > 60 && !example.text.includes("/emf-design:"),
        key,
      );
      assert.match(template.text, /\[[^\]]+\]/);
      assert.equal(
        new Set(Object.values(index[key + "-template"]).map((x) => x.text))
          .size,
        3,
      );
    }
  }
});

test("the tools are discoverable, with stable install and preview paths", () => {
  for (const lang of langs) {
    const base = "/emf-design/" + lang + "/";
    for (const route of ["tokens/", "prompts/", "validator/", "checklists/"]) {
      for (const page of [
        "",
        "start/",
        "claude/",
        "chatgpt/",
        "docs/",
        "examples/",
        "tokens/",
        "prompts/",
        "validator/",
        "checklists/",
      ])
        assert.ok(
          read(lang + "/" + page + "index.html").includes(
            'href="' + base + route + '"',
          ),
          lang + page + " -> " + route,
        );
      const html = read(lang + "/" + route + "index.html");
      assert.ok(
        !html.includes('class="install-link"'),
        route + " should not repeat install links on each token or prompt",
      );
      const links = html.match(/<div class="platform-links">(.*?)<\/div>/)?.[1];
      assert.ok(links?.includes('href="' + base + 'chatgpt/#demo"'));
      assert.ok(
        links.includes(
          'href="https://github.com/makhataibar/emf-design/blob/main/INSTALL.md"',
        ),
        "direct stable GitHub guide",
      );
      assert.ok(
        html.includes('href="' + base + 'claude/"'),
        "localized guide remains in the sidebar",
      );
      assert.ok(
        readFileSync("README.md", "utf8").includes(
          "https://makhataibar.github.io/emf-design/en/" + route,
        ),
      );
    }
  }
});

test("daily checks require real localized tools, not just a generic HTML response", async () => {
  const { website } = await import("../.github/maintenance/check.mjs");
  const serve = (broken) => async (url) => {
    const path = new URL(url).pathname.slice("/emf-design/".length);
    let body = read(path.endsWith("/") ? path + "index.html" : path);
    if (path === broken)
      body = body
        .replaceAll("token-radius-table", "absent")
        .replaceAll("prompt-analyst-template", "absent")
        .replaceAll("table-radius", "absent")
        .replaceAll("checklist-run", "absent");
    return new Response(body);
  };
  assert.equal(await website(serve()), true);
  for (const lang of langs)
    for (const route of ["tokens/", "prompts/", "validator/", "checklists/"]) {
      assert.equal(
        await website(serve(lang + "/" + route)),
        false,
        lang + "/" + route,
      );
    }
});

test("the install guide works from the repository and the standalone Claude bundle", () => {
  for (const file of ["README.md", "claude/README.md"]) {
    const guide = readFileSync(file, "utf8").match(
      /\[Install in Claude Code\]\(([^)]+)\)/,
    )?.[1];
    assert.equal(
      guide,
      "https://github.com/makhataibar/emf-design/blob/main/INSTALL.md",
      file,
    );
  }
});

test("translated prompt and token searches keep the item and use the reader's language", async () => {
  const { search } = await import("../dist/emf-design/search.mjs");
  for (const [query, lang, href, word] of [
    ["Кесте бұрыштары", "ru", "tokens/#token-radius-table", "таблицы"],
    ["Фильтра", "en", "prompts/#prompt-analyst-example", "filter"],
    [
      "Existing stack",
      "kk",
      "prompts/#prompt-implement-template",
      "Технологиялар",
    ],
  ]) {
    const result = search(query, lang).find((r) => r.href === href);
    assert.ok(result, query);
    assert.ok((result.title + " " + result.excerpt).includes(word), word);
  }
});

test("all four translated exercises have stable steps, working previews and distinct URL targets", async () => {
  const { search } = await import("../dist/emf-design/search.mjs");
  let ids;
  for (const lang of langs) {
    const checks = read(lang + "/checklists/index.html");
    const examples = read(lang + "/examples/index.html");
    const steps = [...checks.matchAll(/data-step="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(steps.length >= 12);
    assert.equal(new Set(steps).size, steps.length);
    ids ??= steps;
    assert.deepEqual(steps, ids);
    for (const scenario of ["filter", "edit", "responsive", "confirm"]) {
      assert.ok(checks.includes('id="' + scenario + '"'));
      assert.ok(examples.includes("checklists/#" + scenario));
      assert.ok(examples.includes('data-demo="' + scenario + '"'));
    }
    assert.ok(
      read(lang + "/tokens/index.html").includes("validator/#table-radius"),
    );
    assert.ok(
      read(lang + "/validator/index.html").includes('id="table-radius"'),
    );
    assert.ok(
      search("Interactive checklists", lang).some(
        (x) => x.href === "checklists/",
      ),
    );
    assert.ok(search("CSS", lang).some((x) => x.href === "validator/"));
    for (const name of [
      "validator-ui.mjs",
      "validator-core.mjs",
      "validator.css",
      "checklist-ui.mjs",
      "practice.mjs",
      "runs.mjs",
      "checklists.css",
    ])
      assert.ok(existsSync(join(dir, name)), name);
  }
});
