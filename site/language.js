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
      const warning = document.querySelector("[data-discard]");
      if (
        warning &&
        link.pathname !== location.pathname &&
        [...document.querySelectorAll(".editor input")].some(
          (field) => field.value,
        ) &&
        !window.confirm(warning.dataset.discard)
      ) {
        event.preventDefault();
        return;
      }
      try {
        localStorage.setItem("emf-design.lang", link.hreflang);
      } catch {}
    });
  }
}
