import { icon } from "./art.mjs";
import { properties, roles } from "./validator-core.mjs";

const components = {
  table: "Table|Таблица|Кесте",
  card: "Card|Карточка|Карточка",
  rowHover:
    "Table row on hover|Строка при наведении|Меңзер тигендегі кесте жолы",
  primary: "Primary button|Основная кнопка|Негізгі батырма",
  primaryHover:
    "Primary button on hover|Основная кнопка при наведении|Меңзер тигендегі негізгі батырма",
  field: "Form field|Поле формы|Пішін өрісі",
  alert: "Warning alert|Предупреждение|Ескерту",
  page: "Page|Страница|Бет",
  custom: "Other component|Другой компонент|Басқа компонент",
};
const labels = {
  ...components,
  component: "Component|Компонент|Компонент",
  choose: "Choose a component|Выберите компонент|Компонентті таңдаңыз",
  token: "Choose a token|Выберите токен|Токенді таңдаңыз",
  target: "Expected token|Ожидаемый токен|Күтілетін токен",
  match: "Matches|Совпадает|Сәйкес",
  review: "Needs context|Нужно уточнить|Нақтылау қажет",
  fix: "Fix available|Есть исправление|Түзету бар",
  unchecked: "Unchecked|Не проверено|Тексерілмеді",
  syntax:
    "Unsupported property or syntax.|Свойство или синтаксис не поддерживается.|Қасиет немесе синтаксис қолданылмайды.",
  conflict:
    "Split this rule to check each component.|Разделите правило, чтобы проверить каждый компонент.|Әр компонентті тексеру үшін ережені бөліңіз.",
  role: "Different variable|Другая переменная|Басқа айнымалы",
  fallback: "Different fallback|Другое запасное значение|Қосалқы мән өзгеше",
  select: "Include in CSS|Включить в CSS|CSS кодына қосу",
  selected: "Selected|Выбрано|Таңдалды",
  enter: "Enter a value.|Введите значение.|Мәнді енгізіңіз.",
  empty:
    "Paste a CSS rule to start.|Вставьте правило CSS.|CSS ережесін қойыңыз.",
};

// Keep the browser bundle independent of the site generator and its filesystem.
function data(tr, tokens) {
  const text = Object.fromEntries(
    Object.entries(labels).map(([key, value]) => [key, tr(value)]),
  );
  const json = JSON.stringify({ text, tokens: [...tokens] }).replaceAll(
    "<",
    "\\u003c",
  );
  return `<script type="application/json" data-validator-data>${json}</script>`;
}

function options(tr, keys) {
  return keys
    .map((key) => `<option value="${key}">${tr(components[key])}</option>`)
    .join("");
}

export function validatorPreview({ tr, tokens }) {
  const value = tokens.get("--emf-radius-lg");
  return `<div data-validator="preview">
    <div class="v-bar">
      <strong>${tr("Try a corner radius|Проверьте скругление|Бұрыш радиусын тексеріңіз")}</strong>
      <a href="../validator/#table-radius">${tr("Open CSS validator|Открыть проверку CSS|CSS тексеру құралын ашу")} ${icon("arrow")}</a>
    </div>
    <div class="v-bar" data-interactive hidden>
      <select id="example-role" aria-label="${tr(labels.component)}">${options(tr, ["card", "table"])}</select>
      <code>border-radius: ${value};</code>
      <div data-example-result role="status"></div>
    </div>
    ${data(tr, tokens)}
  </div>`;
}

export function validator({ t, tr, section, tokens }) {
  const value = tokens.get("--emf-radius-lg");
  const example = [".card", "table", ".panel"]
    .map((selector) => `${selector} { border-radius: ${value}; }`)
    .join("\n");
  const title = tr(
    "Check one value|Проверка одного значения|Бір мәнді тексеру",
  );
  const usage = tr(
    "Use a literal value or var() with an optional fallback.|Введите значение или var() с необязательным запасным значением.|Мәнді немесе var() функциясын енгізіңіз. Қосалқы мәнді де көрсетуге болады.",
  );
  const single = section(
    "validator/#table-radius",
    title,
    `<h2>${title}</h2>
    <noscript><p>${tr("Enable JavaScript to check CSS.|Включите JavaScript для проверки CSS.|CSS кодын тексеру үшін JavaScript қызметін қосыңыз.")}</p>
      <code>border-radius: var(--emf-radius-table, ${tokens.get("--emf-radius-table")});</code></noscript>
    <div class="v-guided" data-interactive hidden>
      <div class="v-fields">
        <label>${tr(labels.component)}<select id="check-role">${options(tr, roles)}</select></label>
        <label>${tr("Property|Свойство|Қасиет")}<select id="check-property">${properties.map((key) => `<option>${key}</option>`).join("")}</select></label>
        <label>${t.value}<input id="check-value" type="text" value="${value}" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="value-help"></label>
        <label hidden>${tr(labels.target)}<select id="check-target"></select></label>
      </div>
      <p id="value-help">${usage}</p>
      <div data-check-result role="status"></div>
    </div>`,
    `${usage} ${tr(components.table)} · ${tr(components.card)} · border-radius`,
  );
  return `<div data-validator="full" data-discard="${t.discard}">
    ${single}
    <div class="v-batch" data-interactive hidden>
      <h2>${tr("Check multiple rules|Проверка нескольких правил|Бірнеше ережені тексеру")}</h2>
      <label for="css-source">${tr("Edit the example or paste your CSS.|Измените пример или вставьте свой CSS.|Мысалды өзгертіңіз немесе өз CSS кодыңызды қойыңыз.")}</label>
      <textarea id="css-source" rows="4" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="css-help">${example}</textarea>
      <p id="css-help">${tr("Your CSS stays on this page. Editing it clears selected fixes.|CSS остаётся на этой странице. При изменении кода выбор исправлений сбрасывается.|CSS коды осы бетте ғана қалады. Кодты өзгертсеңіз, түзетулерді қайта таңдау керек.")}</p>
      <details class="help">
        <summary>${tr("What can I check?|Что можно проверить?|Нені тексеруге болады?")} ${icon("down")}</summary>
        <p>${tr("Check one value per declaration. Choose a component for unfamiliar selectors. If the design leaves a value open, choose a token. The spacing unit alone cannot determine a gap.|Проверяется одно значение в каждом объявлении. Для незнакомого селектора выберите компонент. Если в дизайне нет точного значения, укажите токен. По одному лишь базовому шагу нельзя определить отступ.|Әр декларацияда бір мән тексеріледі. Белгісіз селектор үшін компонентті таңдаңыз. Дизайнда нақты мән болмаса, токенді көрсетіңіз. Тек негізгі қадамға қарап аралықты анықтау мүмкін емес.")}</p>
        <code>${properties.join(", ")}</code>
        <p>${tr("Nested rules, at-rules and complex expressions stay unchanged.|Вложенные правила, директивы @ и сложные выражения остаются без изменений.|Ішкі ережелер, @ директивалары мен күрделі өрнектер өзгеріссіз қалады.")}</p>
        <a href="../tokens/">${t.explorer} ${icon("arrow")}</a>
      </details>
      <div data-summary role="status"></div>
      <div data-rules></div>
      <div class="v-bar v-output">
        <h3>${tr("Complete CSS|Полный CSS|Толық CSS коды")}</h3>
        <span data-selected role="status"></span>
        <button class="cta" data-copy-css>${icon("copy")}${tr("Copy CSS|Копировать CSS|CSS кодын көшіру")}</button>
      </div>
      <pre id="css-output"></pre>
      <template data-fix-template><button data-copy-fix>${icon("copy")}${t.copy}</button></template>
    </div>
    ${data(tr, tokens)}
  </div>`;
}
