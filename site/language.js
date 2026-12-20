const supported = ["en", "ru", "kk"];
if (document.documentElement.dataset.root) {
  let saved;
  try {
    saved = localStorage.getItem("emf-design.lang");
  } catch {}
  const choices = [
    saved,
    ...navigator.languages.map((l) => l.toLowerCase().split("-")[0]),
  ];
  location.replace(
    "./" +
      (choices.find((l) => supported.includes(l)) || "en") +
      "/" +
      location.search +
      location.hash,
  );
} else {
  for (const link of document.querySelectorAll("nav [hreflang]")) {
    const update = () => {
      link.hash = location.hash;
    };
    update();
    addEventListener("hashchange", update);
    link.addEventListener("click", (event) => {
      if (
        event.defaultPrevented ||
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        link.hasAttribute("download") ||
        (link.target && link.target.toLowerCase() !== "_self")
      )
        return;
      if (link.pathname === location.pathname) {
        event.preventDefault();
        const menu = link.closest("details");
        menu.open = false;
        menu.querySelector("summary").focus();
      } else {
        const pending = document.querySelector("[data-unsaved][data-discard]");
        if (pending && !window.confirm(pending.dataset.discard)) {
          event.preventDefault();
          return;
        }
        const warning = document.querySelector("[data-discard]");
        const fields = [...document.querySelectorAll(".editor input")];
        if (warning && fields.some((field) => field.value)) {
          if (!window.confirm(warning.dataset.discard)) {
            event.preventDefault();
            return;
          }
          // Clear the old preview before the browser caches it for Back.
          addEventListener(
            "pagehide",
            () => {
              for (const field of fields) {
                field.value = "";
                field.dispatchEvent(new Event("input", { bubbles: true }));
              }
            },
            { once: true },
          );
        }
      }
      try {
        localStorage.setItem("emf-design.lang", link.hreflang);
      } catch {}
    });
  }
}
