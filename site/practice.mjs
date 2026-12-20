// Practice owns only the fictional UI. It never sees run data or grades a step.
function table(root) {
  const $ = (sel) => root.querySelector(sel);
  const rows = [...root.querySelectorAll("tbody tr")];
  let page = 0;
  const set = $("[data-set]");
  const filters = [...root.querySelectorAll("input[value]")];
  function show() {
    const sample = set?.value ?? "pages";
    const statuses = filters.filter((c) => c.checked).map((c) => c.value);
    const matches = rows.filter(
      (row, i) =>
        (sample === "pages" || (sample === "pair" ? i < 2 : i === 0)) &&
        (!statuses.length || statuses.includes(row.dataset.status)),
    );
    const visible = matches.slice(page * 2, page * 2 + 2);
    for (const row of rows) row.hidden = !visible.includes(row);
    const count = Math.ceil(matches.length / 2);
    $("[data-pager]").hidden = count < 2;
    $("output").textContent = page + 1 + " / " + count;
    $("[data-prev]").disabled = page === 0;
    $("[data-next]").disabled = page >= count - 1;
    if (set) $("[data-no-match]").hidden = !!matches.length;
    else $("[data-detail]").textContent = "";
  }
  if (set) {
    const reset = () => {
      for (const c of filters) c.checked = false;
      page = 0;
      show();
    };
    set.onchange = reset;
    for (const c of filters)
      c.onchange = () => {
        page = 0;
        show();
      };
    for (const button of root.querySelectorAll("[data-reset]"))
      button.onclick = () => {
        reset();
        filters[0].focus();
      };
  } else {
    const narrow = $("[data-narrow]");
    narrow.onchange = () =>
      $(".lab-table").classList.toggle("narrow", narrow.checked);
    for (const row of rows)
      row.querySelector("button").onclick = () => {
        $("[data-detail]").textContent =
          row.cells[0].textContent + " · " + row.cells[1].textContent;
      };
  }
  for (const [control, delta] of [
    ["[data-prev]", -1],
    ["[data-next]", 1],
  ]) {
    $(control).onclick = () => {
      page += delta;
      show();
      if ($(control).disabled)
        $(delta === 1 ? "[data-prev]" : "[data-next]").focus();
    };
  }
  show();
}
function project(root) {
  const $ = (sel) => root.querySelector(sel);
  const open = $("[data-open]"),
    dialog = $("dialog");
  $("[data-cancel]").onclick = () => dialog.close();
  if (root.dataset.demo === "edit") {
    const name = $("[data-name]"),
      desc = $("textarea"),
      error = $("#name-error");
    open.onclick = () => {
      name.value = $("[data-project]").textContent;
      desc.value = $("[data-desc]").textContent;
      error.hidden = true;
      name.removeAttribute("aria-invalid");
      dialog.showModal();
    };
    $("form").onsubmit = (e) => {
      e.preventDefault();
      if (!name.value.trim()) {
        error.hidden = false;
        name.setAttribute("aria-invalid", "true");
        name.focus();
        return;
      }
      $("[data-project]").textContent = name.value.trim();
      $("[data-desc]").textContent = desc.value;
      dialog.close();
      open.focus();
    };
  } else {
    const restart = $("[data-restart]");
    function archive(value) {
      open.hidden = value;
      restart.hidden = $("[data-archived]").hidden = !value;
      (value ? restart : open).focus();
    }
    open.onclick = () => dialog.showModal();
    $("[data-archive]").onclick = () => {
      dialog.close();
      archive(true);
    };
    restart.onclick = () => archive(false);
  }
}
export function enablePractice(root) {
  if (root.querySelector("table")) table(root);
  else project(root);
  root.hidden = false;
}
