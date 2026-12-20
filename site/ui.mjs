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
    if (open && button === toggle) $("input").focus();
  };
}
document.addEventListener("click", (e) => {
  if (!languages.contains(e.target)) languages.open = false;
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
let activeFeedback;
for (const button of document.querySelectorAll("[data-copy]")) {
  button.hidden = false;
  const original = button.innerHTML;
  const feedback = document.createElement("span");
  feedback.setAttribute("role", "status");
  button.parentElement.after(feedback);
  let reset;
  button.onclick = async () => {
    const content = button.previousElementSibling;
    clearTimeout(reset);
    if (activeFeedback) activeFeedback.textContent = "";
    activeFeedback = feedback;
    try {
      await navigator.clipboard.writeText(content.textContent);
      button.textContent = $("article").dataset.done;
      reset = setTimeout(() => (button.innerHTML = original), 1500);
    } catch {
      if (activeFeedback !== feedback) return;
      button.innerHTML = original;
      getSelection().selectAllChildren(content);
      feedback.textContent = $("article").dataset.manual;
    }
  };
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
  const article = $("article");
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
  $("#links").addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    expand(toggle, false);
    if (a.pathname === location.pathname && a.hash)
      document.getElementById(a.hash.slice(1))?.focus();
  });
  const { search } = await import("./search.mjs");
  const input = $("input"),
    results = $("#results");
  input.parentElement.hidden = false;
  document.addEventListener("keydown", (e) => {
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
