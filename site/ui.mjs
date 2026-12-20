const $ = (s) => document.querySelector(s);
const hamburger = $(".hamb"),
  toggle = $(".toggle"),
  languages = $("nav details");
function expand(button, open) {
  button?.setAttribute("aria-expanded", String(open));
}
for (const button of [hamburger, toggle].filter(Boolean)) {
  button.onclick = () => {
    const open = button.getAttribute("aria-expanded") !== "true";
    expand(button, open);
    if (open && button === toggle) $("#links input[type=search]").focus();
  };
}
function inTabLink(e) {
  const a = e.target.closest("a[href]");
  if (
    !a ||
    e.defaultPrevented ||
    e.button ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    e.altKey ||
    a.hasAttribute("download") ||
    (a.target && a.target.toLowerCase() !== "_self")
  )
    return;
  return a;
}
document.addEventListener("click", (e) => {
  if (!languages.contains(e.target)) languages.open = false;
  const a = inTabLink(e);
  // Language links handle their own confirmation and saved preference.
  if (!a || a.matches("nav [hreflang]")) return;
  if (a.origin === location.origin && a.pathname === location.pathname) {
    if (a.hash && a.search === location.search) return;
    if (!a.hash && document.querySelector("[data-discard]")) {
      e.preventDefault();
      const heading = $("article h1");
      heading.tabIndex = -1;
      heading.focus();
      window.scrollTo(0, 0);
      return;
    }
  }
  const pending =
    $("[data-unsaved][data-discard]") ||
    ($(".editor .live:not([hidden])") && $("[data-discard]"));
  if (pending && !window.confirm(pending.dataset.discard)) e.preventDefault();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (languages.open) {
      languages.open = false;
      languages.querySelector("summary").focus();
      return;
    }
    for (const btn of [toggle, hamburger])
      if (btn?.getAttribute("aria-expanded") === "true") {
        expand(btn, false);
        btn.focus();
        break;
      }
  }
});
const article = $("article");
if (article) {
  const status = document.createElement("div");
  status.className = "copy-status";
  status.setAttribute("role", "status");
  article.append(status);
  let timeout;
  for (const button of document.querySelectorAll("[data-copy]")) {
    button.hidden = false;
    button.onclick = async () => {
      const content =
        button.parentElement.querySelector("code:not([hidden])") ||
        button.previousElementSibling;
      clearTimeout(timeout);
      try {
        await navigator.clipboard.writeText(content.textContent);
        status.textContent = article.dataset.done;
      } catch {
        getSelection().selectAllChildren(content);
        status.textContent = article.dataset.manual;
      }
      timeout = setTimeout(() => (status.textContent = ""), 3000);
    };
  }
}

for (const editor of document.querySelectorAll(".editor")) {
  const original =
    editor.parentElement.querySelector("[data-original]").textContent;
  const fields = [...editor.querySelectorAll("input")];
  const preview = editor.querySelector("[data-preview]");
  function refresh() {
    let i = 0;
    preview.textContent = original.replace(
      /\[[^\]]+\]/g,
      (slot) => fields[i++].value.trim() || slot,
    );
    editor.querySelector(".live").hidden = !fields.some((field) =>
      field.value.trim(),
    );
  }
  editor.hidden = false;
  editor.oninput = refresh;
  editor.querySelector("[data-clear]").onclick = () => {
    for (const field of fields) field.value = "";
    refresh();
    fields[0].focus();
  };
  refresh();
}

function enableExplorer(search) {
  const filter = $("#token-filter"),
    format = $("#format");
  const groups = [...document.querySelectorAll(".token-group")];
  const showFormat = () => {
    for (const row of document.querySelectorAll(".snippet")) {
      row
        .querySelectorAll("code")
        .forEach((code, i) => (code.hidden = i !== format.selectedIndex));
    }
  };
  function apply() {
    const q = filter.value.trim();
    const ids = new Set(
      search(q, document.documentElement.lang)
        .filter((x) => x.href.startsWith("tokens/#"))
        .map((x) => x.href.split("#")[1]),
    );
    for (const group of groups) {
      for (const row of group.querySelectorAll("section"))
        row.hidden = !!q && !ids.has(row.id);
      group.hidden = !group.querySelector("section:not([hidden])");
    }
    $("#no-tokens").hidden = groups.some((group) => !group.hidden);
  }
  function reveal(hash) {
    const row = document.getElementById(hash.slice(1));
    if (!row?.closest(".token-grid")) return;
    if (row.hidden) {
      filter.value = "";
      apply();
    }
    row.scrollIntoView();
  }
  $(".tool-controls").hidden = false;
  format.onchange = showFormat;
  filter.oninput = apply;
  showFormat();
  apply();
  reveal(location.hash);
  addEventListener("hashchange", () => reveal(location.hash));
  return reveal;
}
const resume = $("[data-return]");
if (resume) {
  const fallback = resume.cloneNode(true);
  function updateReturn() {
    // The fragment selects an existing local link, never a URL from the visitor.
    const source = document.getElementById(location.hash.slice(1));
    if (source?.matches(".origins > a")) {
      resume.href = source.href;
      resume.textContent = "← " + source.textContent;
    } else {
      resume.href = fallback.href;
      resume.replaceChildren(...fallback.cloneNode(true).childNodes);
    }
  }
  updateReturn();
  addEventListener("hashchange", updateReturn);
}
if (toggle) {
  const current = () => {
    const id =
      location.hash || (location.pathname.endsWith("/docs/") ? "#tokens" : "");
    for (const a of document.querySelectorAll("#sections a")) {
      if (a.pathname === location.pathname && (!a.hash || a.hash === id))
        a.setAttribute("aria-current", a.hash ? "location" : "page");
      else a.removeAttribute("aria-current");
    }
  };
  addEventListener("hashchange", current);
  current();
  const { search } = await import("./search.mjs");
  const reveal = $("#token-filter") ? enableExplorer(search) : null;
  $("#links").addEventListener("click", (e) => {
    const a = inTabLink(e);
    if (!a) return;
    expand(toggle, false);
    if (a.pathname === location.pathname && a.hash) {
      // A hidden result cannot receive keyboard focus, even on a repeated hash.
      reveal?.(a.hash);
      document.getElementById(a.hash.slice(1))?.focus();
    }
  });
  const input = $("#links input[type=search]"),
    results = $("#results");
  input.parentElement.hidden = false;
  document.addEventListener("keydown", (e) => {
    if (e.target.closest(".editor, .lab, [data-validator]")) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (toggle.offsetWidth) expand(toggle, true);
      input.focus();
      input.select();
    }
  });
  input.oninput = () => {
    const active = !!input.value.trim();
    results.hidden = !active;
    $("#sections").hidden = active;
    results.replaceChildren();
    if (!active) return;
    for (const hit of search(input.value, document.documentElement.lang)) {
      const a = document.createElement("a"),
        b = document.createElement("b"),
        span = document.createElement("span");
      a.href = article.dataset.base + hit.href;
      b.textContent = hit.title;
      span.textContent = hit.excerpt;
      a.append(b, span);
      results.append(a);
    }
    if (!results.childElementCount) results.textContent = results.dataset.empty;
  };
  $("#links").onkeydown = (e) => {
    if (e.isComposing) return;
    const list = [input, ...results.querySelectorAll("a")];
    const i = list.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === "Enter" && i === 0) list[1]?.click();
    if (["ArrowDown", "ArrowUp"].includes(e.key) && list.length > 1) {
      e.preventDefault();
      list[
        (i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length
      ].focus();
    }
  };
  input.oninput();
}

if ($("[data-demo]") && !$("#checklist-run")) {
  const { enablePractice } = await import("./practice.mjs");
  for (const demo of document.querySelectorAll("[data-demo]"))
    enablePractice(demo);
}
if ($("#checklist-run")) {
  const { initChecklists } = await import("./checklist-ui.mjs");
  initChecklists($("#checklist-run"));
}

if ($("[data-validator]")) {
  const { initValidator } = await import("./validator-ui.mjs");
  initValidator();
}
