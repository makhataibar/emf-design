import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  copyFileSync,
  rmSync,
} from "node:fs";
import { icon, diagram } from "./art.mjs";
import { words, copy, roles, skills } from "./content.mjs";
import { toolWords, explorer, library, tokens } from "./tools.mjs";
import { validator, validatorPreview } from "./validator.mjs";
import { checklists, demo } from "./checklists.mjs";
import { scenarios } from "./checklist-content.mjs";
import { cues } from "./captions.mjs";

const out = "dist/emf-design/";
const base = "/emf-design/";
const repo = "https://github.com/makhataibar/emf-design";
const listings = {
  claude: "https://claude.ai/plugins/id/671776d1-7d80-4163-9ddb-e6b15aca5fbf%40anthropic-plugin-directory?via=directory",
  chatgpt: "https://chatgpt.com/plugins/plugin_asdk_app_6b250fbaa5cc819193ed12e9e3356428",
};
const languages = { en: "English", ru: "Русский", kk: "Қазақша" };
const entries = Object.entries(languages);
// Use only the reviewed, single-command shell blocks from the GitHub guide.
const instructions = readFileSync("INSTALL.md", "utf8");
const [quick, add, install, list, enable] = [
  ...instructions.matchAll(/```sh\n([^\n]+)\n```/g),
].map((match) => match[1]);
const source = quick?.match(
  /^claude plugin install emf-design --marketplace (makhataibar\/emf-design#claude-v\d+\.\d+\.\d+)$/,
)?.[1];
if (
  !source ||
  add !== "claude plugin marketplace add " + source ||
  install !== "claude plugin install emf-design@emf-design" ||
  list !== "claude plugin list" ||
  enable !== "claude plugin enable emf-design@emf-design"
)
  throw Error("Check the terminal commands and release tags in INSTALL.md");
const tag = source.split("#")[1];
const version = tag.slice("claude-v".length);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const file of [
  "icon.svg",
  "emf-design-1.1.mp4",
  "site/style.css",
  "site/language.js",
  "site/ui.mjs",
  "site/checklist-ui.mjs",
  "site/practice.mjs",
  "site/runs.mjs",
  "site/checklists.css",
  "site/validator.css",
  "site/validator-core.mjs",
  "site/validator-ui.mjs",
  "site/search.mjs",
  "skills/designer/references/variables.css",
]) {
  copyFileSync(file, out + file.split("/").pop());
}
const write = (path, data) => writeFileSync(out + path, data);
write(
  "index.html",
  `<!doctype html><html lang="en" data-root="true"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EMF Design</title>
<script src="language.js"></script><h1>EMF Design</h1>${entries.map(([l, name]) => `<a lang="${l}" href="./${l}/">${name}</a>`).join(" · ")}</html>`,
);
const origin = "https://makhataibar.github.io";
const index = {};
const logo = readFileSync("icon.svg", "utf8");
const time = (s) =>
  "00:0" + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + ".000";
for (const [i, [lang]] of entries.entries()) {
  function tr(row) {
    const parts = row.split("|");
    if (parts.length === 1) return row;
    if (parts.length !== 3 || !parts[i]) throw Error(row);
    return parts[i];
  }
  const t = Object.fromEntries(
    Object.entries({ ...copy, ...words, ...toolWords }).map(([k, v]) => [
      k,
      tr(v),
    ]),
  );
  const url = base + lang + "/";
  write(
    lang + ".vtt",
    "WEBVTT\n\n" +
      cues
        .map(([a, b, c]) => time(a) + " --> " + time(b) + "\n" + tr(c))
        .join("\n\n") +
      "\n",
  );
  function table(before = false, full = false) {
    return `<div class="table"><table><thead><tr><th>${t.project}</th><th>${t.status}</th>${full ? "<th>" + t.actions + "</th>" : ""}</tr></thead><tbody>${before ? `<tr><td>Orchard</td><td><i></i>${t.draft}</td></tr>` : ""}<tr><td>Meadow</td><td><i class="green"></i>${t.complete}</td>${full ? `<td>${t.view} →</td>` : ""}</tr></tbody></table></div>`;
  }
  const tools = [
    ["validator/", t.validator, "implement", t.validatorDesc, validator],
    ["checklists/", t.checklists, "checks", t.checkDesc, checklists],
    ["tokens/", t.explorer, "tokens", t.tokenDesc, explorer],
    ["prompts/", t.library, "analyst", t.promptDesc, library],
  ];
  const origins = [];
  function installLink(id, path, label) {
    origins.push(`<a id="from-${id}" href="${url}${path}">${label}</a>`);
    return `<a class="install-link" href="${url}claude/#from-${id}">${t.installLink} ${icon("arrow")}</a>`;
  }
  const home = `<main class="wrap"><section class="hero"><div><h1>${t.title}<br><em>${t.line}</em></h1><p>${t.intro}</p><div class="actions"><a class="cta button" href="${url}start/">${t.start} ${icon("arrow")}</a><a href="${url}chatgpt/#demo">${icon("play")}${t.demo}</a></div>${installLink("home", "", t.home)}</div>
 <div class="dots scene"><div class="ask"><span>✦</span>${t.ask}</div><div class="sheet"><div class="studio"><b>Studio Alpha</b>${t.projects}</div><div class="filter"><span>${t.status} · ${t.complete} ${icon("down")}</span>${t.clear}</div>${table(false, true)}</div></div></section>
 <section class="free-tools"><h2>${t.free}</h2><div class="choices">${tools.map(([href, title, key, desc]) => `<a class="card" href="${url}${href}"><b>${icon(key)} ${title} →</b>${desc}</a>`).join("")}</div></section>
 <section class="compare"><div><h3>${t.before}</h3>${table(true)}</div>${icon("arrow")}<div><h3>${t.after}</h3>${table()}</div>
 <div class="notes">${[
   [t.statusTitle, t.statusText],
   [t.clear, t.clearText],
 ]
   .map(
     ([title, note], i) =>
       `<div><small>${i + 1}</small><b>${title}</b><p>${note}</p></div>`,
   )
   .join("")}</div></section>
 <section class="roles"><h2>${t.roles}</h2><div>${roles.map(([k, n, d]) => `<a href="${url}docs/#${k}">${icon(k)}<b>${tr(n)} ↗</b>${tr(d)}</a>`).join("")}</div></section></main>`;
  function box(label, text, code = false) {
    return `<h3>${label}</h3><div class="box ${code ? "code" : ""}"><${code ? "code" : "span"}>${text}</${code ? "code" : "span"}><button data-copy hidden>${icon("copy")}${t.copy}</button></div>`;
  }
  const examples = `<a class="more" href="${url}examples/">${t.work} →</a>`;
  const navItems = [
    ["start/", t.start, "home"],
    ["claude/", "Claude Code", "implement"],
    ["chatgpt/", "ChatGPT", "play"],
    ["examples/", t.examples, "examples"],
    ...tools.map(([route, title, key]) => [route, title, key]),
    ["docs/#roles", t.roles, "designer"],
    ["docs/#flow", t.flow, "emf-design"],
    ...skills.map(([k], index) => [
      "docs/#" + k,
      t[k],
      k,
      index === 0 ? t.skills : "",
    ]),
  ];
  function sidebar() {
    return `<aside><button class="toggle" aria-expanded="false" aria-controls="links">${icon("search")}${t.browse}${icon("down")}</button>
 <div id="links"><label hidden>${icon("search")}<input type="search" placeholder="${t.search}" aria-label="${t.search}" aria-controls="results"><kbd>⌘K</kbd></label>
 <div id="results" aria-live="polite" data-empty="${t.empty}" hidden></div>
 <div id="sections">${navItems.map(([href, label, key, heading]) => `${heading ? "<h4>" + heading + "</h4>" : ""}<a href="${url}${href}">${icon(key)}${label}</a>`).join("")}</div></div></aside>`;
  }
  // Index each translated section under its stable route, excluding site navigation.
  function section(href, title, html, searchable) {
    const text =
      searchable ??
      html
        .replace(
          /<svg\b[^>]*>[\s\S]*?<\/svg>|<button\b[^>]*>[\s\S]*?<\/button>/g,
          " ",
        )
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    const row = (index[href] ??= {});
    if (row[lang]) throw Error("Duplicate search target " + href);
    row[lang] = {
      title,
      text: text.startsWith(title + " ") ? text.slice(title.length + 1) : text,
    };
    const [route, fragment] = href.split("#");
    if (!fragment) return html;
    const link =
      route === "docs/" || route === "examples/"
        ? installLink(fragment, href, title)
        : "";
    return `<section tabindex="-1" id="${fragment}">${html}${link}</section>`;
  }
  function page(route, title, desc, body) {
    const path = lang + "/" + route;
    const alternate = entries
      .map(
        ([l]) =>
          `<link rel="alternate" hreflang="${l}" href="${origin}${base}${l}/${route}">`,
      )
      .join("\n");
    const switcher = entries
      .map(
        ([l, name]) =>
          `<a href="${base}${l}/${route}" lang="${l}" hreflang="${l}" ${lang === l ? 'aria-current="true"' : ""}>${name}</a>`,
      )
      .join("");
    mkdirSync(out + path, { recursive: true });
    write(
      path + "index.html",
      `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · EMF Design</title><meta name="description" content="${desc.replaceAll('"', "&quot;")}">
<link rel="canonical" href="${origin}${url}${route}">
${alternate}
<link rel="icon" href="${base}icon.svg">
<link rel="stylesheet" href="${base}variables.css"><link rel="stylesheet" href="${base}style.css">
${["examples/", "checklists/"].includes(route) ? `<link rel="stylesheet" href="${base}checklists.css">` : ""}
${["validator/", "tokens/"].includes(route) ? `<link rel="stylesheet" href="${base}validator.css">` : ""}
<script defer src="${base}language.js"></script><script type="module" src="${base}ui.mjs"></script>
<noscript><style>nav,#links{display:flex;flex-wrap:wrap}.hamb,.toggle{display:none}</style></noscript></head>
<body><header><div class="wrap bar"><a class="brand" href="${url}">${logo} EMF Design</a>
<button class="hamb" aria-expanded="false" aria-controls="nav" aria-label="${t.menu}">${icon("menu")}</button>
<nav id="nav"><a href="${url}docs/">${t.docs}</a><a href="${url}examples/">${t.examples}</a>
<details><summary aria-label="${t.language}">${icon("globe")}${lang.toUpperCase()}${icon("down")}</summary><div>${switcher}</div></details>
<a class="git" href="${repo}">GitHub ↗</a></nav></div></header>
${route ? `<main class="wrap guide">${sidebar()}<article data-base="${url}" data-done="${t.done}" data-manual="${t.manual}"><div class="crumb"><a href="${url}docs/">${t.docs}</a> / ${route === "docs/" ? t.skills : title}</div>${body}</article></main>` : body}
<footer class="wrap">${["support", "privacy", "terms"].map((k) => `<a href="${repo}/blob/main/${k.toUpperCase()}.md">${t[k]}</a>`).join("")}</footer></body></html>`,
    );
  }
  page("", t.title + " " + t.line, t.intro, home);
  page(
    "start/",
    t.platform,
    t.startDesc,
    section(
      "start/",
      t.platform,
      `<h1>${t.platform}</h1>
 <div class="choices">${[
   ["claude", t.openClaude, t.claudeSummary, t.installLink],
   ["chatgpt", t.openChatGPT, t.chatSummary, t.demo],
 ]
   .map(
     ([k, label, summary, guide]) =>
       `<div class="card platform"><a href="${listings[k]}"><b>${label} ↗</b></a><p>${summary}</p><a href="${url}${k}/">${guide} →</a></div>`,
   )
   .join("")}</div>`,
    ) + examples,
  );
  for (const [route, title, , desc, render] of tools) {
    const intro = section(route, title, `<h1>${title}</h1><p>${desc}</p>`);
    const links = `<div class="platform-links"><a href="${repo}/blob/main/INSTALL.md">${t.claude} ↗</a><a href="${url}chatgpt/#demo">${t.chatgpt} →</a></div>`;
    const context = { t, tr, section, tokens };
    const preview = route === "tokens/" ? validatorPreview(context) : "";
    const content = render(context);
    const existing = route === "tokens/" || route === "prompts/";
    page(route, title, desc, intro + (existing ? links + preview + content : content + links));
  }
  const tokenPrompt = tr(skills.find(([id]) => id === "tokens")[1]);
  const tokenAnswer = "--emf-radius-table: 16px;";
  function command(value) {
    return `<div class="box command"><code>${value}</code><button data-copy hidden aria-label="${t.copy} — ${value}">${icon("copy")}${t.copy}</button></div>`;
  }
  function help(label, content) {
    return `<details class="help"><summary>${label}${icon("down")}</summary>${content}</details>`;
  }
  const guide = `<div class="install">
    <h1>${t.claude}</h1>
    <p>${t.install}</p>
    ${help(t.setup, `<p>${t.setupHelp}</p><a href="https://code.claude.com/docs/en/quickstart">${t.quickstart} ↗</a>`)}
    <p><a href="${listings.claude}">${t.openClaude} ↗</a></p>
    <h2><span>1</span>${t.quick}</h2>
    <a class="source" href="${repo}/tree/${tag}/claude">makhataibar/emf-design · v${version} ↗</a>
    <p>${t.reviewSource}</p>
    <p>${t.run}</p>
    ${command(quick)}
    ${help(t.fallback, `<p>${t.add}</p>${command(add)}<p>${t.finish}</p>${command(install)}`)}
    <h2><span>2</span>${t.verifyInstall}</h2>
    ${command(list)}
    <p>${t.verifyHelp.replace("{version}", version)}</p>
    ${help(t.trouble, `<p>${t.retry}</p><code>${enable}</code><p><a href="${repo}/blob/main/INSTALL.md">${t.guide} ↗</a></p>`)}
    <details class="help" data-ai-check>
      <summary>${t.aiCheck}${icon("down")}</summary>
      <p>${t.aiNotice}</p>
      ${box(t.prompt, "/emf-design:tokens " + tokenPrompt)}
      <p><strong>${t.aiExample}</strong> <mark><code>${tokenAnswer}</code></mark></p>
      <p>${t.aiRetry.replace("{version}", version)}</p>
    </details>
  </div>`;
  page(
    "chatgpt/",
    t.chatgpt,
    t.chatSummary,
    section(
      "chatgpt/",
      t.chatgpt,
      `<h1>${t.chatgpt}</h1><p>${t.chatSummary}</p>
 <div class="platform-links"><a href="${listings.chatgpt}">${t.openChatGPT} ↗</a></div>
 <video id="demo" controls playsinline preload="metadata" aria-label="${t.demo}" src="${base}emf-design-1.1.mp4">${entries.map(([l, n]) => `<track kind="captions" label="${n}" src="${base}${l}.vtt" srclang="${l}"${l === lang ? " default" : ""}>`).join("")}</video>
 <p>${t.tryChat}</p>${box(t.prompt, tokenPrompt)}${box(t.expected, tokenAnswer, true)}`,
    ) + examples,
  );
  const tokenGuide = section(
    "docs/#tokens",
    t.tokens,
    `<div class="topic"><div><h1>${t.tokens}</h1><p>${t.desc}</p>
 ${box(t.prompt, tokenPrompt)}${box(t.output, tokenAnswer, true)}</div><div class="dots">${diagram}</div></div>
 <div class="usage"><h2>${t.usage}</h2><p>${t.use}</p>${box("CSS", "border-radius: var(--emf-radius-table);", true)}</div>`,
  );
  const byRole = section(
    "docs/#roles",
    t.roles,
    `<h2>${t.roles}</h2><div class="choices">${roles.map(([k, n, d]) => `<a class="card" href="#${k}"><b>${tr(n)} →</b>${tr(d)}</a>`).join("")}</div>`,
  );
  const workflow = section(
    "docs/#flow",
    t.flow,
    `<h2>${t.flow}</h2><p>${t.steps}</p>`,
  );
  const overview = section(
    "docs/#skills",
    t.skills,
    `<h2>${t.skills}</h2><div class="actions">${skills.map(([id]) => `<a href="#${id}">${id}</a>`).join("")}</div>`,
  );
  const guides = skills
    .filter(([id]) => id !== "tokens")
    .map(([id, q, a]) =>
      section(
        "docs/#" + id,
        t[id],
        `<h2>${t[id]}</h2>${box(t.prompt, tr(q))}${box(t.expected, tr(a))}`,
      ),
    )
    .join("");
  page(
    "docs/",
    t.docs,
    t.docDesc,
    tokenGuide + examples + byRole + workflow + overview + guides + examples,
  );
  const filter = section(
    "examples/#filter",
    t.filter,
    `<h2>01 / ${t.filter}</h2>${box(t.prompt, t.case1)}<p>${t.result1}</p>
 <ol>${[
   ["designer", t.layout],
   ["implement", t.code],
   ["screenshot", t.verify],
 ]
   .map(
     ([id, text]) =>
       `<li><a href="${url}docs/#${id}">${t[id]}</a> — ${text}</li>`,
   )
   .join("")}</ol>${demo("filter", { t, tr }, true)}`,
  );
  const edit = section(
    "examples/#edit",
    t.edit,
    `<h2>02 / ${t.edit}</h2>${box(t.prompt, t.case2)}<p>${t.result2}</p>${demo("edit", { t, tr }, true)}`,
  );
  page(
    "examples/",
    t.work,
    t.exampleDesc,
    section("examples/", t.work, `<h1>${t.work}</h1><p>${t.studio}</p>`) +
      filter +
      edit +
      ["responsive", "confirm"]
        .map((key, i) => {
          const title = tr(scenarios[key].title);
          return section(
            "examples/#" + key,
            title,
            `<h2>0${i + 3} / ${title}</h2><p>${tr(scenarios[key].steps[0][2])} ${tr(scenarios[key].steps[0][3])}</p>${demo(key, { t, tr }, true)}`,
          );
        })
        .join("") +
      `<a class="more" href="${url}docs/#flow">${t.flow} →</a>`,
  );
  // Fragment targets set the starting point for Tab. Keep them before setup.
  const targets = `<div hidden class="origins">${origins.join("")}</div>`;
  const resume = `<a class="cta resume" data-return href="${url}examples/">${t.work} ${icon("arrow")}</a>`;
  page(
    "claude/",
    t.claude,
    t.install,
    targets + section("claude/", t.claude, guide) + resume,
  );
}
write("index.mjs", "export default " + JSON.stringify(index));
