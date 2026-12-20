import { readFileSync } from "node:fs";
import { icon } from "./art.mjs";
import { prompts } from "./prompts.mjs";

export const toolWords = {
  validator: "CSS validator|Проверка CSS|CSS тексеру",
  validatorDesc:
    "Check a value or paste styles for several components. Review fixes before copying. Your CSS stays in this tab.|Проверьте одно значение или вставьте стили нескольких компонентов. Выберите исправления и скопируйте результат. CSS остаётся в этой вкладке.|Бір мәнді тексеріңіз немесе бірнеше компоненттің стилін енгізіңіз. Түзетулерді таңдап, нәтижені көшіріңіз. CSS осы қойындыда қалады.",
  checklists:
    "Interactive checklists|Интерактивные чек-листы|Интерактивті тексеру тізімдері",
  checkDesc:
    "Practice on four examples or test your own app. Record results and export a report.|Попробуйте четыре примера или проверьте своё приложение. Отметьте результаты и выгрузите отчёт.|Төрт мысалда жаттығыңыз немесе өз қолданбаңызды тексеріңіз. Нәтижелерді белгілеп, есепті жүктеп алыңыз.",
  free: "Free tools|Бесплатные инструменты|Тегін құралдар",
  explorer: "Token explorer|Каталог токенов|Токендер каталогы",
  library: "Prompt library|Библиотека запросов|Сұраулар кітапханасы",
  tokenDesc:
    "Explore 31 EMF design tokens. Copy a value, a CSS variable with a fallback or a complete declaration.|Изучите 31 дизайн-токен EMF. Скопируйте значение, CSS-переменную с запасным значением или объявление целиком.|EMF жүйесінің 31 дизайн токенін қараңыз. Мәнді, қосалқы мәні бар CSS айнымалысын немесе толық декларацияны көшіріңіз.",
  promptDesc:
    "Try six examples or adapt a template for your own project. Paste the result into your AI chat. No plugin needed.|Попробуйте шесть примеров или заполните шаблон для своего проекта. Вставьте результат в чат с ИИ. Плагин не нужен.|Алты мысалды қолданып көріңіз немесе үлгіні жобаңызға бейімдеңіз. Нәтижені ЖИ чатына қойыңыз. Плагин қажет емес.",
  find: "Search by name or value|Поиск по названию или значению|Атауы не мәні бойынша іздеу",
  format: "Copy as|Формат копирования|Көшіру пішімі",
  value: "Value|Значение|Мән",
  variable: "CSS variable|CSS-переменная|CSS айнымалысы",
  declaration: "Declaration|Объявление|Декларация",
  none: "No matching tokens. Try 16px.|Токены не найдены. Попробуйте 16px.|Токендер табылмады. 16px деп іздеп көріңіз.",
  example: "Example|Пример|Мысал",
  template: "Template|Шаблон|Үлгі",
  fill: "Customize|Заполнить шаблон|Үлгіні толтыру",
  previewLabel: "Your prompt|Ваш запрос|Сұрауыңыз",
  local:
    "Your entries stay on this page. Only paste information you can share.|Данные остаются на этой странице. Вставляйте в чат только то, чем можно делиться.|Енгізген деректеріңіз осы бетте ғана қалады. Чатқа бөлісуге рұқсатыңыз бар ақпаратты ғана қойыңыз.",
  discard:
    "Changing language clears your entries. Continue?|При смене языка введённые данные исчезнут. Продолжить?|Тілді ауыстырсаңыз, енгізілген деректер өшеді. Жалғастырасыз ба?",
  manual:
    "Text selected. Copy it manually.|Текст выделен. Скопируйте его вручную.|Мәтін таңдалды. Оны қолмен көшіріңіз.",
};

// Labels and grouping are editorial. All CSS names and values come from the public sheet.
const groups = [
  [
    "Brand|Бренд|Бренд",
    {
      "color-primary": "Primary|Основной|Негізгі",
      "color-primary-hover":
        "Primary hover|Основной при наведении|Меңзер тигендегі негізгі түс",
      "color-primary-light": "Primary tint|Светлый фон|Ашық реңк",
      "color-primary-opacity-70":
        "Primary at 70%|Основной при 70% непрозрачности|Негізгі түс (70%)",
      "color-accent": "Accent|Акцент|Екпін",
      "color-accent-hover":
        "Accent hover|Акцент при наведении|Меңзер тигендегі екпін",
      "color-brand-deep": "Deep blue|Тёмно-синий|Қою көк",
    },
  ],
  [
    "Text|Текст|Мәтін",
    {
      "color-text": "Body text|Основной текст|Негізгі мәтін",
      "color-text-secondary": "Secondary text|Вторичный текст|Қосымша мәтін",
      "color-text-heading": "Heading|Заголовок|Тақырып",
      "color-text-muted": "Muted text|Приглушённый текст|Көмескі мәтін",
    },
  ],
  [
    "Surfaces|Фоны|Фондар",
    {
      "color-bg-page": "Page|Страница|Бет",
      "color-bg-container": "Container|Контейнер|Контейнер",
      "color-bg-table-hover":
        "Table row hover|Строка при наведении|Меңзер тигендегі кесте жолы",
      "color-bg-disabled":
        "Disabled control|Неактивный элемент|Белсенді емес элемент",
    },
  ],
  [
    "Borders|Границы|Жиектер",
    {
      "color-border": "Default border|Обычная граница|Әдепкі жиек",
      "color-border-strong": "Strong border|Контрастная граница|Айқын жиек",
      "color-divider": "Divider|Разделитель|Бөлгіш",
      "color-border-control": "Control border|Граница поля|Өріс жиегі",
    },
  ],
  [
    "Status|Статусы|Күйлер",
    {
      "color-success": "Success|Успех|Сәтті",
      "color-warning": "Warning|Предупреждение|Ескерту",
      "color-error": "Error|Ошибка|Қате",
      "color-neutral": "Neutral|Нейтральный|Бейтарап",
      "color-warning-bg": "Warning background|Фон предупреждения|Ескерту фоны",
    },
  ],
  [
    "Corner radius|Скругление углов|Бұрыштарды дөңгелектеу",
    {
      "radius-sm": "Small|Малый радиус|Кіші радиус",
      "radius-md": "Medium|Средний радиус|Орташа радиус",
      "radius-lg":
        "Large · cards|Большой радиус · карточки|Үлкен радиус · карточкалар",
      "radius-table": "Table corners|Углы таблицы|Кесте бұрыштары",
    },
  ],
  [
    "Spacing|Отступы|Аралықтар",
    {
      "spacing-unit": "Base spacing|Базовый шаг|Негізгі аралық",
      "form-item-margin-bottom":
        "Below a form field|Под полем формы|Пішін өрісінің асты",
    },
  ],
  [
    "Typography|Типографика|Типографика",
    {
      "font-family": "Font family|Гарнитура|Қаріптер тобы",
    },
  ],
];

const sheet = readFileSync("skills/designer/references/variables.css", "utf8");
export const tokens = new Map(
  [...sheet.matchAll(/(--emf-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
    name,
    value,
  ]),
);
const escapeText = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function sample(key, name) {
  const type = key.split("-")[0];
  return `<span class="sample ${type}" style="--sample:var(${name})" aria-hidden="true">${type === "font" ? "Aa" : ""}</span>`;
}
export function explorer({ t, tr, section }) {
  const unused = new Set(tokens.keys());
  const catalog = groups
    .map(([category, labels]) => {
      const rows = Object.entries(labels)
        .map(([key, label]) => {
          const name = "--emf-" + key;
          if (!unused.delete(name))
            throw Error("Unknown or repeated token " + name);
          const value = tokens.get(name);
          const formats = [
            value,
            `var(${name}, ${value})`,
            `${name}: ${value};`,
          ];
          const id = "token-" + key;
          return section(
            "tokens/#" + id,
            name,
            `<div class="token-name">${sample(key, name)}<div><a href="#${id}">${tr(label)}</a><code>${name}</code></div></div>
        <div class="snippet">${formats.map((x) => `<code>${escapeText(x)}</code>`).join("")}
        <button data-copy hidden aria-label="${t.copy} ${name}" title="${t.copy}">${icon("copy")}</button></div>`,
            [tr(category), tr(label), ...formats].join(" · "),
          );
        })
        .join("");
      return `<div class="token-group"><h2>${tr(category)}</h2><div class="token-grid">${rows}</div></div>`;
    })
    .join("");
  if (unused.size)
    throw Error("Missing token labels for " + [...unused].join(", "));
  return `<div class="tool-controls" hidden>
    <label>${icon("search")}<input id="token-filter" type="search" aria-label="${t.find}" placeholder="${t.find}" autocomplete="off"></label>
    <label>${t.format}<select id="format"><option>${t.value}</option><option>${t.variable}</option><option>${t.declaration}</option></select></label>
    </div><p id="no-tokens" role="status" hidden>${t.none}</p>${catalog}`;
}

export function library({ t, tr, section }) {
  const items = Object.entries(prompts);
  const jump = items
    .map(
      ([key]) => `<a href="#prompt-${key}-example">${icon(key)}${t[key]}</a>`,
    )
    .join("");
  const cards = items
    .map(([key, entry]) => {
      const id = "prompt-" + key;
      const title = tr(entry.title);
      const original = tr(entry.template);
      const fields = [...original.matchAll(/\[([^\]]+)\]/g)]
        .map(
          ([, label]) =>
            `<label>${escapeText(label)}<input type="text" autocomplete="off" spellcheck="false"></label>`,
        )
        .join("");
      const copy = (kind, label, text) =>
        `<div class="prompt-text"><span data-${kind}>${escapeText(text)}</span><button data-copy hidden>${icon("copy")}${t.copy} · ${label}</button></div>`;
      const example = section(
        `prompts/#${id}-example`,
        `${title} · ${t.example}`,
        `<div class="skill-label">${icon(key)} ${t[key]}</div>
      <h2><a href="#${id}-example">${title}</a></h2>
      <h3>${t.example}</h3>${copy("example", t.example, tr(entry.example))}
      <p class="expected"><strong>${t.expected}</strong> ${tr(entry.result)}</p>`,
      );
      const template = section(
        `prompts/#${id}-template`,
        `${title} · ${t.template}`,
        `<h3><a href="#${id}-template">${t.template}</a></h3>
      ${copy("original", t.template, original)}
      <div class="editor" hidden>
        <div class="editor-head"><strong>${t.fill}</strong><button data-clear>${t.clear}</button></div>
        <div class="fields">${fields}</div>
        <div class="live" hidden><strong>${t.previewLabel}</strong>${copy("preview", t.previewLabel, original)}</div>
      </div>`,
        t[key] + " · " + original,
      );
      return `<div class="prompt-pair">${example}${template}</div>`;
    })
    .join("");
  return `<div class="jump">${jump}</div><p class="notice" data-discard="${t.discard}">${t.local}</p>${cards}`;
}
