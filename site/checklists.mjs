import { scenarios, runLabels } from "./checklist-content.mjs";
import { statuses } from "./runs.mjs";
import { icon } from "./art.mjs";

const sample = {
  sample: "Sample data|Пример данных|Үлгі деректер",
  only: "Drafts only|Только черновики|Тек нобайлар",
  pages: "Multiple pages|Несколько страниц|Бірнеше бет",
  empty: "No matching projects.|Совпадений нет.|Сәйкес жоба жоқ.",
  reset: "Clear filters|Сбросить фильтры|Сүзгілерді тазалау",
  narrow: "Narrow table|Узкая таблица|Тар кесте",
  next: "Next|Далее|Келесі",
  prev: "Previous|Назад|Алдыңғы",
  edit: "Edit|Изменить|Өзгерту",
  save: "Save|Сохранить|Сақтау",
  name: "Name|Название|Атауы",
  desc: "Description|Описание|Сипаттамасы",
  missing:
    "Enter a project name.|Введите название проекта.|Жоба атауын енгізіңіз.",
  cancel: "Cancel|Отмена|Бас тарту",
  confirm:
    "Archive Orchard?|Отправить Orchard в архив?|Orchard жобасы мұрағатқа жіберілсін бе?",
  archive: "Archive|В архив|Мұрағатқа жіберу",
  archived: "Archived|В архиве|Мұрағатта",
  consequence:
    "Orchard will leave the active project list in this example.|Orchard исчезнет из списка активных проектов в этом примере.|Бұл мысалда Orchard белсенді жобалар тізімінен алынады.",
  restart: "Reset example|Начать заново|Мысалды қалпына келтіру",
  view: "View|Открыть|Ашу",
};

function translate(rows, tr) {
  return Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, tr(v)]));
}
function demoBody(id, t, s) {
  if (id === "edit")
    return `<div class="lab-row"><strong data-project>Orchard</strong><button data-open>${s.edit}</button></div>
 <div data-desc></div>
 <dialog aria-labelledby="edit-title"><form novalidate autocomplete="off">
 <h3 id="edit-title">${s.edit} · Orchard</h3>
 <label>${s.name}<input required autofocus data-name maxlength="80" aria-describedby="name-error"></label>
 <div id="name-error" role="alert" hidden>${s.missing}</div>
 <label>${s.desc}<textarea rows="2" maxlength="250"></textarea></label>
 <div class="lab-row"><button type="button" data-cancel>${s.cancel}</button><button class="lab-primary">${s.save}</button></div>
 </form></dialog>`;
  if (id === "confirm")
    return `<div class="lab-row"><strong>Orchard</strong>
 <span data-archived hidden>${s.archived}</span>
 <button data-open>${s.archive}</button><button hidden data-restart>${s.restart}</button></div>
 <dialog aria-labelledby="archive-title" aria-describedby="archive-meaning">
 <h3 id="archive-title">${s.confirm}</h3><p id="archive-meaning">${s.consequence}</p>
 <div class="lab-row"><button autofocus data-cancel>${s.cancel}</button><button class="lab-primary" data-archive>${s.archive}</button></div></dialog>`;
  const filter = id === "filter";
  const rows = ["Orchard", "Meadow", "Harbor", "Brook"]
    .map(
      (name, i) =>
        `<tr data-status="${i === 1 ? "complete" : "draft"}"><td>${name}</td><td><i class="${i === 1 ? "green" : ""}"></i>${i === 1 ? t.complete : t.draft}</td>${filter ? "" : `<td><button data-view aria-label="${s.view} ${name}">${s.view}</button></td>`}</tr>`,
    )
    .join("");
  const controls = filter
    ? `<label>${s.sample}<select data-set><option value="pair">Orchard + Meadow</option><option value="pages">${s.pages}</option><option value="only">${s.only}</option></select></label>
 <div class="lab-row" role="group" aria-label="${t.status}"><b>${t.status}</b>
 <label><input type="checkbox" value="draft"> ${t.draft}</label>
 <label><input type="checkbox" value="complete"> ${t.complete}</label>
 <button data-reset>${s.reset}</button></div>`
    : `<label><input type="checkbox" data-narrow> ${s.narrow}</label>`;
  return `${controls}
 <div class="lab-table" tabindex="0" role="region" aria-label="Studio Alpha">
 <table><thead><tr><th>${t.project}</th><th>${t.status}</th>${filter ? "" : `<th>${t.actions}</th>`}</tr></thead><tbody>${rows}</tbody></table>
 </div>
 <div class="lab-row" data-pager><button data-prev>${s.prev}</button><output></output><button data-next>${s.next}</button></div>
 ${filter ? `<div role="status" data-no-match hidden>${s.empty} <button data-reset>${s.reset}</button></div>` : "<output data-detail></output>"}`;
}

export function demo(id, { t, tr }, preview = false) {
  const text = translate(runLabels, tr);
  return `<div hidden class="lab lab-demo" data-demo="${id}">
 <div class="lab-heading"><b>Studio Alpha</b><span>${text.try}</span></div>
 ${demoBody(id, t, translate(sample, tr))}
 ${preview ? `<a class="more" href="../checklists/#${id}">${text.full} ${icon("arrow")}</a>` : ""}</div>`;
}

export function checklists({ t, tr, section }) {
  const l = translate(runLabels, tr);
  const options = statuses
    .map((s) => `<option value="${s}">${l[s]}</option>`)
    .join("");
  const toolbar = `<div class="lab-tools" hidden>
 <div class="lab-row">
 <div class="lab-modes"><button data-mode="practice">${l.practice}</button><button data-mode="real">${l.real}</button></div>
 <button data-new>+ ${l.blank}</button>
 <button class="lab-primary" data-report>${icon("analyst")} ${l.report}</button>
 </div>
 <div class="lab-row lab-name"><label>${l.name}<input type="text" spellcheck="false" maxlength="85" autocomplete="off" placeholder="${l.untitled}" data-run-name></label>
 <button data-save aria-describedby="lab-privacy">${l.save}</button></div>
 <div class="lab-caption" role="status" data-status></div>
 <div class="lab-caption" id="lab-privacy" hidden>${l.local}</div>
 <details class="lab-saved"><summary>${l.manage} <span data-count></span></summary>
 <div data-list></div>
 <button data-clear-runs>${l.clearAll}</button>
 </details>
 <dialog data-report-dialog aria-label="${l.report}">
 <div class="lab-row"><b>${l.report}</b><button autofocus data-close>${l.close} ×</button></div>
 <label><input type="checkbox" data-include> ${l.notes}</label>
 <pre tabindex="0"></pre><div class="lab-row"><button data-copy-report>${icon("copy")} ${t.copy}</button>
 <button class="lab-primary" data-download>${l.download}</button></div><div role="status"></div>
 </dialog></div>`;
  const links = Object.entries(scenarios)
    .map(
      ([id, row], i) =>
        `<a href="#${id}"><span>0${i + 1}</span>${tr(row.title)}</a>`,
    )
    .join("");
  const content = Object.entries(scenarios)
    .map(([id, row]) => {
      const title = tr(row.title);
      const items = row.steps
        .map(
          ([
            key,
            version,
            action,
            result,
          ]) => `<li data-step="${id}-${key}" data-version="${version}">
 <div><b data-action>${tr(action)}</b><div data-expected>${tr(result)}</div></div>
 <div class="lab-fields" hidden><select aria-label="${tr(action)}">${options}</select>
 <label>${l.note}<textarea spellcheck="false" autocomplete="off" rows="1" maxlength="2000"></textarea></label></div></li>`,
        )
        .join("");
      return section(
        "checklists/#" + id,
        title,
        `<h2>${title}</h2><div class="lab-hint"></div>${demo(id, { t, tr })}<ol>${items}</ol>`,
        [title, ...row.steps.flatMap(([, , a, b]) => [tr(a), tr(b)])].join(
          " · ",
        ),
      );
    })
    .join("");
  return `<div id="checklist-run" class="lab" data-discard="${l.discard}" data-words="${JSON.stringify(l).replaceAll('"', "&quot;")}">
 ${toolbar}<div class="lab-links">${links}</div>
 <div class="lab-progress" hidden><progress aria-label="${l.marked}"></progress><output></output></div>
 ${content}</div>`;
}
