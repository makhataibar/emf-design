import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  copyFileSync,
  rmSync,
} from "node:fs";
import { copy, roles, skills } from "./content.mjs";
import { cues } from "./captions.mjs";

const out = "dist/emf-design/";
const base = "/emf-design/";
const repo = "https://github.com/makhataibar/emf-design";
const languages = { en: "English", ru: "Русский", kk: "Қазақша" };
const entries = Object.entries(languages);
const install = readFileSync("INSTALL.md", "utf8").match(
  /```text\n(\/plugin marketplace add makhataibar\/emf-design#claude-v[\d.]+\n\/plugin install emf-design@emf-design)\n```/,
)[1];
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const file of [
  "icon.svg",
  "emf-design-1.1.mp4",
  "site/style.css",
  "site/language.js",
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
const art = readFileSync("site/layers.svg", "utf8");
const time = (s) =>
  "00:0" + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + ".000";
const icons = [
  "M3 21l4-12 12-6 2 2-6 12-12 4 7-7 M13 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0",
  "M5 4h14v17H5z M9 9h6 M9 13h6 M9 17h3",
  "M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16",
];
for (const [i, [lang]] of entries.entries()) {
  function tr(row) {
    const parts = row.split("|");
    if (parts.length === 1) return row;
    if (parts.length !== 3 || !parts[i]) throw Error(row);
    return parts[i];
  }
  const t = Object.fromEntries(
    Object.entries(copy).map(([k, v]) => [k, tr(v)]),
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
  const start = `<a class="button" href="${url}start/">${t.start} <span>→</span></a>`;
  const examples = `<a href="${url}examples/">${t.work} →</a>`;
  const roleCards = roles
    .map(
      ([id, name, desc], j) =>
        `<a class="card" href="${url}docs/#${id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[j]}"/></svg><strong>${tr(name)} <span>↗</span></strong>${tr(desc)}</a>`,
    )
    .join("");
  function sample(q, a) {
    return `<blockquote>${tr(q)}</blockquote><b>${t.expected}</b><p>${tr(a)}</p>`;
  }
  function page(path, title, body) {
    const route = path ? path + "/" : "";
    const nav = ["docs", "examples"]
      .map(
        (k) =>
          `<a href="${url}${k}/" ${path === k ? 'aria-current="page"' : ""}>${t[k]}</a>`,
      )
      .join("");
    const switcher = entries
      .map(
        ([l, name]) =>
          `<a href="${base}${l}/${route}" lang="${l}" hreflang="${l}" title="${name}" ${lang === l ? 'aria-current="true"' : ""}>${l.toUpperCase()}</a>`,
      )
      .join("");
    mkdirSync(out + lang + "/" + route, { recursive: true });
    write(
      lang + "/" + route + "index.html",
      `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · EMF Design</title><link rel="icon" href="${base}icon.svg">
<link rel="stylesheet" href="${base}variables.css"><link rel="stylesheet" href="${base}style.css">
<script defer src="${base}language.js"></script></head>
<body><header><div class="wrap"><a class="brand" href="${url}"><img src="${base}icon.svg" alt="">EMF Design</a>
<nav>${nav}</nav><nav aria-label="${t.language}">${switcher}</nav><a class="git" href="${repo}">GitHub ↗</a></div></header>
<main>${path ? `<article class="wrap"><h1>${title}</h1>${body}</article>` : body}</main>
<footer><div class="wrap"><a href="${repo}">EMF Design ↗</a>${["support", "privacy", "terms"].map((k) => `<a href="${repo}/blob/main/${k.toUpperCase()}.md">${t[k]}</a>`).join("")}</div></footer></body></html>`,
    );
  }
  page(
    "",
    t.title,
    `<section class="hero"><div class="wrap"><div><h1>${t.title}<br><em>${t.line}</em></h1><p>${t.intro}</p>
  <div class="actions">${start}<a href="${url}chatgpt/#demo"><span aria-hidden="true">▷</span> ${t.demo}</a></div></div>${art}</div></section>
  <section class="wrap"><h2>${t.roles}</h2><div class="cards">${roleCards}</div></section>`,
  );
  page(
    "start",
    t.platform,
    `<div class="cards">${[
      ["claude", "Claude Code", t.install],
      ["chatgpt", "ChatGPT", t.preview],
    ]
      .map(
        ([k, n, d]) =>
          `<a class="card" href="${url}${k}/"><strong>${n} →</strong>${d}</a>`,
      )
      .join("")}</div>${examples}`,
  );
  page(
    "claude",
    "Claude Code",
    `<p>${t.install}</p><p>${t.commands}</p><pre>${install}</pre><p>${t.restart}</p>
  ${sample("/emf-design:tokens " + tr(skills[4][1]), skills[4][2])}<a href="${repo}/blob/main/INSTALL.md">${t.guide} ↗</a> · ${examples}`,
  );
  page(
    "chatgpt",
    "ChatGPT",
    `<p>${t.preview}</p><video id="demo" controls playsinline preload="metadata" aria-label="${t.demo}" src="${base}emf-design-1.1.mp4">${entries.map(([l, n]) => `<track kind="captions" label="${n}" src="${base}${l}.vtt" srclang="${l}"${l === lang ? " default" : ""}>`).join("")}</video>
  <p>${examples}</p><p>${t.existing}</p>${sample(...skills[4].slice(1))}`,
  );
  page(
    "docs",
    t.docs,
    `<div class="actions"><a href="#roles">${t.role}</a><a href="#skills">${t.skills}</a><a href="#flow">${t.flow}</a>${start}</div>
  <h2 id="roles">${t.roles}</h2><div class="cards">${roleCards}</div>
  <h2 id="flow">${t.flow}</h2><p>${t.steps}</p>${examples}
  <h2 id="skills">${t.skills}</h2><div class="actions">${skills.map(([id]) => `<a href="#${id}">${id}</a>`).join("")}</div>
  ${skills.map(([id, q, a]) => `<section id="${id}"><h3>${id}</h3>${sample(q, a)}${examples}</section>`).join("")}`,
  );
  page(
    "examples",
    t.work,
    `<p>${t.studio}</p><h2>01 / ${t.filter}</h2>${sample(copy.case1, copy.result1)}
  <ol>${[
    ["designer", t.layout],
    ["implement", t.code],
    ["screenshot", t.verify],
  ]
    .map(
      ([id, text]) =>
        `<li><a href="${url}docs/#${id}">${id}</a> — ${text}</li>`,
    )
    .join("")}</ol>
  <h2>02 / ${t.edit}</h2>${sample(copy.case2, copy.result2)}<a href="${url}docs/#flow">${t.flow} →</a>`,
  );
}
