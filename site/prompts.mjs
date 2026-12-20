// English | Russian | Kazakh. Bracketed text doubles as the localized field label.
export const prompts = {
  "emf-design": {
    title: "Plan a new feature|Планирование функции|Жаңа мүмкіндікті жоспарлау",
    example:
      "Studio Alpha needs a project status filter. Orchard is a draft and Meadow is complete. Plan the work from a short brief to visual review. For each step, give one deliverable and a check.|Студии Alpha нужен фильтр проектов по статусу. Orchard — черновик, Meadow завершён. Составь план от краткого ТЗ до визуальной проверки. Для каждого шага укажи результат и способ его проверки.|Alpha студиясына жобаларды күйі бойынша сүзу қажет. Orchard — нобай, Meadow аяқталған. Қысқа техникалық тапсырмадан бастап көріністі тексеруге дейінгі жұмысты жоспарла. Әр қадамның нәтижесін және оны тексеру жолын жаз.",
    result:
      "The plan connects a filter rule, a sketch, an implementation task and a check that only Meadow remains when Complete is selected.|План связывает правило фильтрации, эскиз, задачу на разработку и проверку того, что при выборе «Завершён» виден только Meadow.|Жоспар сүзу ережесін, нобайды, әзірлеу тапсырмасын және «Аяқталған» күйін таңдағанда тек Meadow қалатынын тексеруді қамтиды.",
    template:
      "Plan the work on [Feature] for [Audience]. Go from requirements to a layout, implementation and visual review. Give a deliverable and a measurable check for each step. List open questions.|Составь план работы над функцией «[Функция]» для аудитории «[Аудитория]». Пройди от требований до макета, разработки и визуальной проверки. Укажи результат и измеримый критерий для каждого шага. Перечисли открытые вопросы.|«[Мүмкіндік]» бойынша «[Аудитория]» тобына арналған жұмысты жоспарла. Талаптардан бастап макет, әзірлеу және көріністі тексеру кезеңдерін қамты. Әр кезеңнің нәтижесін, өлшенетін шартын және ашық сұрақтарды жаз.",
  },
  analyst: {
    title:
      "Test a status filter|Проверка фильтра по статусу|Күй сүзгісін тексеру",
    example:
      "Orchard is a draft and Meadow is complete. Write acceptance tests for selecting Complete, clearing the filter and finding no matches. Each change starts on page one. Name the visible projects in each test.|Orchard — черновик, Meadow завершён. Составь приёмочные тесты для выбора статуса «Завершён», сброса фильтра и пустой выдачи. После каждого изменения открывается первая страница. Укажи видимые проекты в каждом тесте.|Orchard — нобай, Meadow аяқталған. «Аяқталған» күйін таңдау, сүзгіні тазалау және нәтиже табылмау жағдайларына қабылдау сынақтарын жаз. Әр өзгерістен кейін бірінші бет ашылады. Әр сынақта көрінетін жобаларды ата.",
    result:
      "Only Meadow matches. Clearing restores Orchard and Meadow. An empty result offers a way to clear the filter.|Подходит только Meadow. После сброса видны Orchard и Meadow. При пустой выдаче можно сбросить фильтр.|Тек Meadow сәйкес келеді. Сүзгіні тазалағанда Orchard пен Meadow қайта көрінеді. Нәтиже болмаса, сүзгіні тазалауға болады.",
    template:
      "Write acceptance tests for [User action] on [Screen]. Use these fictional records — [Test data]. State the starting state, action and visible result for success, reset and no matches. Flag missing rules.|Напиши приёмочные тесты для действия «[Действие]» на экране «[Экран]». Используй вымышленные записи — [Тестовые данные]. Укажи начальное состояние, действие и видимый результат для успеха, сброса и пустой выдачи. Отметь недостающие правила.|«[Экран]» экранындағы «[Әрекет]» әрекетіне қабылдау сынақтарын жаз. Ойдан шығарылған деректерді қолдан — [Сынақ деректері]. Сәтті орындалу, қалпына келтіру және бос нәтиже үшін бастапқы күйді, әрекет пен көрінетін нәтижені көрсет. Жетіспейтін ережелерді ата.",
  },
  designer: {
    title:
      "Adapt a table for phones|Таблица на телефоне|Телефонға арналған кесте",
    example:
      "Sketch a phone layout in text for a project table with Name, Status and Edit. Put a filter above the table and pagination below it. Keep status labels readable without color. Show the empty state too.|Опиши текстом макет таблицы проектов на телефоне. Сохрани название, статус и действие «Изменить». Размести фильтр над таблицей, а навигацию по страницам под ней. Статус должен быть понятен без цвета. Покажи и пустое состояние.|Телефондағы жобалар кестесінің макетін мәтінмен сипатта. Атауды, күйді және «Өңдеу» әрекетін сақта. Сүзгіні кестенің үстіне, бет ауыстыруды астына орналастыр. Күйді түссіз де түсінуге болсын. Бос күйді де көрсет.",
    result:
      "The sketch shows the controls in order, a labeled status for every row and a clear action when the list is empty.|На эскизе видны порядок элементов, текстовый статус каждой строки и действие для пустого списка.|Нобайда элементтердің реті, әр жолдағы күй атауы және тізім бос кездегі әрекет көрсетілген.",
    template:
      "Sketch [Screen] for [Device] in text. Include [Required controls]. Show the reading order, narrow layout and loading, empty and error states. Explain how the layout works with a keyboard.|Опиши текстом макет экрана «[Экран]» для устройства «[Устройство]». Добавь элементы управления — [Обязательные элементы]. Покажи порядок чтения, узкий экран, загрузку, пустое состояние и ошибку. Объясни управление с клавиатуры.|«[Құрылғы]» үшін «[Экран]» экранының макетін мәтінмен сипатта. Басқару элементтерін қос — [Міндетті элементтер]. Оқу ретін, тар экрандағы орналасуды, жүктелу, бос және қате күйлерін көрсет. Пернетақтамен басқаруды түсіндір.",
  },
  implement: {
    title: "Handle a form error|Обработка ошибки формы|Пішін қатесін өңдеу",
    example:
      "Write a short JavaScript submit handler for a project dialog. Name is required. If blank, keep the description, show an inline error and focus Name. Save once after correction. Include a test for each path.|Напиши короткий обработчик отправки формы проекта на JavaScript. Название обязательно. Если оно пустое, сохрани описание, покажи ошибку у поля и переведи на него фокус. После исправления сохрани проект один раз. Добавь тесты обоих сценариев.|Жоба пішінін жіберуге арналған қысқа JavaScript кодын жаз. Атау міндетті. Бос болса, сипаттаманы сақта, өріс жанында қате көрсетіп, фокусты атауға ауыстыр. Түзеткен соң жобаны бір рет сақта. Екі жағдайға да сынақ қос.",
    result:
      "An invalid submission keeps the dialog open and skips the save. Correcting the name allows one save.|При ошибке окно остаётся открытым, сохранение не вызывается. После исправления названия выполняется одно сохранение.|Қате болса, терезе ашық қалады, сақтау орындалмайды. Атау түзетілген соң жоба бір рет сақталады.",
    template:
      "Implement [Interaction] using [Existing stack]. Follow this rule — [Validation rule]. Preserve entered values on error and restore focus after success. Show the smallest code change and tests for both paths.|Реализуй действие «[Действие]» на основе текущего стека «[Стек]». Правило проверки — [Правило]. Сохрани введённые значения при ошибке и верни фокус после успеха. Покажи минимальные изменения кода и тесты обоих сценариев.|«[Технологиялар]» көмегімен «[Әрекет]» әрекетін іске асыр. Тексеру шарты — [Ереже]. Қате кезінде деректерді сақта, сәтті аяқталса фокусты қайтар. Кодтағы ең аз өзгеріс пен екі жағдайдың сынақтарын көрсет.",
  },
  tokens: {
    title: "Check a corner radius|Проверка скругления|Бұрыш радиусын тексеру",
    example:
      "A table uses a 12px corner radius. Compare it with these EMF tokens — --emf-radius-lg is 12px for cards and --emf-radius-table is 16px for tables. Give the correct CSS with a fallback.|У таблицы радиус скругления 12px. Сравни его с токенами EMF — для карточек --emf-radius-lg равен 12px, для таблиц --emf-radius-table равен 16px. Дай исправленный CSS с запасным значением.|Кесте бұрышының радиусы 12px. EMF токендерімен салыстыр — карточкаларға арналған --emf-radius-lg мәні 12px, кестелерге арналған --emf-radius-table мәні 16px. Қосалқы мәні бар дұрыс CSS кодын бер.",
    result: "border-radius: var(--emf-radius-table, 16px);",
    template:
      "Compare [CSS property and value] on [Component] with [Token declaration from the explorer]. Explain any difference and show a CSS correction using the supplied token and fallback. Do not invent missing values.|Сравни «[CSS-свойство и значение]» у компонента «[Компонент]» с объявлением «[Токен из каталога]». Объясни расхождения и исправь CSS с помощью этого токена и запасного значения. Не придумывай отсутствующие значения.|«[Компонент]» элементіндегі «[CSS қасиеті мен мәні]» жазбасын «[Каталогтағы токен декларациясы]» жазбасымен салыстыр. Айырмасын түсіндіріп, берілген токен мен қосалқы мән арқылы CSS кодын түзет. Жоқ мәндерді ойдан шығарма.",
  },
  screenshot: {
    title:
      "Review visible differences|Сверка экрана с макетом|Экранды макетпен салыстыру",
    example:
      "Review this screen description. The reference shows a filter above the table, status text and pagination below. The screen has only colored status dots, a filter below the rows and no visible pagination. List differences and checks that require interaction.|Сравни описание экрана с образцом. В образце фильтр над таблицей, статусы подписаны, внизу есть навигация по страницам. На экране только цветные точки статусов, фильтр под строками, навигации не видно. Перечисли различия и проверки, требующие взаимодействия.|Экран сипаттамасын үлгімен салыстыр. Үлгіде сүзгі кесте үстінде, күйлер мәтінмен берілген, төменде бет ауыстыру бар. Экранда күйлер тек түрлі түсті нүктемен берілген, сүзгі жолдардың астында, бет ауыстыру көрінбейді. Айырмашылықтар мен әрекет арқылы тексерілетін тұстарды ата.",
    result:
      "The review flags the filter position, missing labels and pagination. Keyboard behavior needs a separate test.|Проверка выявляет другое положение фильтра, отсутствие подписей и навигации. Управление с клавиатуры нужно проверить отдельно.|Сүзгінің орны, күй атаулары мен бет ауыстырудың жоқтығы белгіленеді. Пернетақтамен басқаруды бөлек тексеру қажет.",
    template:
      "Compare [Screen description] with [Reference requirements]. List visible differences, impact and a fix for each. Separate observations from checks that require interaction. Use a redacted image only if I attach one.|Сравни описание «[Описание экрана]» с требованиями «[Требования к макету]». Для каждого видимого отличия укажи последствия и исправление. Отдели наблюдения от интерактивных проверок. Учитывай обезличенный снимок, только если я его приложу.|«[Экран сипаттамасы]» мен «[Макет талаптары]» деректерін салыстыр. Әр көрінетін айырмашылықтың әсерін және түзету жолын көрсет. Бақылаулар мен әрекетті қажет ететін тексерулерді бөлек жаз. Жеке деректері өшірілген суретті қоссам ғана пайдалан.",
  },
};
