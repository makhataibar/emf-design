// Change a step's version only when its meaning changes. Labels may be retranslated.
export const scenarios = {
  filter: {
    title: "Status filter|Фильтр по статусу|Күй сүзгісі",
    steps: [
      [
        "match",
        1,
        "Choose Complete|Выберите «Завершён»|«Аяқталған» күйін таңдаңыз",
        "Only completed projects remain. In Studio Alpha, that’s Meadow.|Остаются только завершённые проекты. В Studio Alpha это Meadow.|Тек аяқталған жобалар қалады. Studio Alpha мысалында бұл Meadow.",
      ],
      [
        "clear",
        1,
        "Clear the filter|Сбросьте фильтр|Сүзгіні тазалаңыз",
        "All projects return, including drafts.|Снова видны все проекты, включая черновики.|Барлық жобалар, соның ішінде нобайлар да қайта көрінеді.",
      ],
      [
        "page",
        1,
        "Use several pages. Filter from page two.|Откройте список на несколько страниц. Задайте фильтр на второй странице.|Бірнеше беті бар тізімнің екінші бетінде сүзгіні қолданыңыз.",
        "Filtering starts on the first page of results.|Результаты открываются с первой страницы.|Нәтижелер бірінші беттен бастап көрсетіледі.",
      ],
      [
        "empty",
        1,
        "With only drafts in the list, choose Complete.|В списке из одних черновиков выберите «Завершён».|Тізімде тек нобайлар болғанда «Аяқталған» күйін таңдаңыз.",
        "A no matches message offers a way to clear the filter.|Вместо строк появляется сообщение об отсутствии совпадений и кнопка сброса фильтра.|Сәйкес жоба табылмағаны туралы хабар мен сүзгіні тазалау түймесі көрінеді.",
      ],
    ],
  },
  edit: {
    title: "Form validation|Проверка формы|Пішінді тексеру",
    steps: [
      [
        "missing",
        1,
        "Change the description, clear the required name and save.|Измените описание, очистите обязательное название и сохраните.|Сипаттаманы өзгертіп, міндетті атауды өшіріңіз де, сақтаңыз.",
        "The dialog stays open, the name shows an error and the description stays intact.|Окно остаётся открытым. У названия видна ошибка, а описание сохраняется в поле.|Терезе жабылмайды. Атау жанында қате көрсетіліп, сипаттама сақталады.",
      ],
      [
        "save",
        1,
        "Enter a valid name and save.|Укажите название и сохраните.|Дұрыс атау енгізіп, сақтаңыз.",
        "The row updates and focus returns to Edit.|Строка обновляется, фокус возвращается на «Изменить».|Жол жаңарып, фокус «Өзгерту» түймесіне оралады.",
      ],
      [
        "cancel",
        1,
        "Edit again and cancel.|Внесите ещё одно изменение и отмените его.|Тағы бір өзгеріс енгізіп, одан бас тартыңыз.",
        "The last saved values remain.|Остаются последние сохранённые значения.|Соңғы сақталған мәндер өзгермейді.",
      ],
    ],
  },
  responsive: {
    title: "Responsive tables|Адаптивные таблицы|Бейімделетін кестелер",
    steps: [
      [
        "width",
        1,
        "Narrow the table and scroll across it.|Сузьте таблицу и прокрутите её по горизонтали.|Кестені тарылтып, көлденеңінен жылжытыңыз.",
        "Only the table scrolls sideways. Row actions stay reachable.|По горизонтали прокручивается только таблица. Действия в строках доступны.|Тек кесте көлденең жылжиды. Жолдағы әрекеттер қолжетімді.",
      ],
      [
        "status",
        1,
        "Read each project status.|Прочитайте статусы проектов.|Әр жобаның күйін оқыңыз.",
        "Text identifies the status alongside the color.|Рядом с цветовым индикатором виден текст статуса.|Түсті белгінің жанында күй атауы бар.",
      ],
      [
        "keys",
        1,
        "Use Tab to reach the row actions and change pages.|Перейдите клавишей Tab к действиям в строке и смените страницу.|Tab пернесімен жол әрекеттеріне өтіп, бетті ауыстырыңыз.",
        "Focus stays visible and page controls sit below the rows.|Фокус виден, кнопки навигации находятся под таблицей.|Фокус көрініп тұрады. Бет ауыстыру түймелері кестенің астында.",
      ],
    ],
  },
  confirm: {
    title: "Confirmation dialogs|Окна подтверждения|Растау терезелері",
    steps: [
      [
        "open",
        1,
        "Open a confirmation on a test record.|Откройте подтверждение для тестовой записи.|Сынақ жазбасы үшін растау терезесін ашыңыз.",
        "Focus moves into a titled dialog that explains the consequence.|Фокус переходит в окно с заголовком и описанием последствий.|Фокус атауы бар терезеге өтеді. Онда әрекеттің салдары түсіндіріледі.",
      ],
      [
        "dismiss",
        1,
        "Choose Cancel.|Нажмите «Отмена».|«Бас тарту» түймесін басыңыз.",
        "Nothing changes and focus returns to the trigger.|Запись не меняется. Фокус возвращается на кнопку вызова.|Жазба өзгермейді. Фокус бастапқы түймеге оралады.",
      ],
      [
        "escape",
        1,
        "Open it again and press Escape.|Откройте окно снова и нажмите Escape.|Терезені қайта ашып, Escape пернесін басыңыз.",
        "The dialog closes without applying the action.|Окно закрывается без выполнения действия.|Әрекет орындалмай, терезе жабылады.",
      ],
    ],
  },
};

export const runLabels = {
  practice: "Practice|Тренировка|Жаттығу",
  real: "Real app|Своё приложение|Өз қолданбаңыз",
  untested: "Untested|Не проверено|Тексерілмеді",
  passed: "Passed|Пройдено|Сәтті өтті",
  failed: "Failed|Ошибка|Қате",
  blocked: "Blocked|Заблокировано|Бұғатталды",
  na: "Not applicable|Неприменимо|Қатысы жоқ",
  history:
    "Previous results · excluded from totals|Предыдущие результаты вне итогов|Бұрынғы нәтижелер қорытындыға кірмейді",
  untitled: "Untitled run|Проверка без названия|Атаусыз тексеру",
  name: "Run name|Название проверки|Тексеру атауы",
  save: "Save on this device|Сохранить на устройстве|Осы құрылғыда сақтау",
  saved: "Saved in this browser|Сохранено в браузере|Браузерде сақталды",
  conflict:
    "Another tab changed or deleted this run. Your draft is still here. Export your report before leaving.|В другой вкладке эту проверку изменили или удалили. Черновик остался здесь. Перед выходом выгрузите отчёт.|Бұл тексеру басқа қойындыда өзгертілді немесе жойылды. Нобайыңыз осы бетте қалды. Шықпас бұрын есепті жүктеп алыңыз.",
  changed: "Unsaved changes|Есть изменения|Сақталмаған өзгерістер",
  local:
    "Anyone using this browser profile can see saved names, results and notes. Save again after editing.|Названия, результаты и заметки видны всем, кто использует этот профиль браузера. После изменений сохраните проверку снова.|Сақталған атауларды, нәтижелер мен жазбаларды осы браузер профилін қолданатын кез келген адам көре алады. Өзгерткеннен кейін қайта сақтаңыз.",
  ephemeral:
    "Only on this page until you save.|Данные останутся на странице до сохранения.|Сақтағанға дейін деректер тек осы бетте болады.",
  error:
    "Could not save. Copy or download your report before leaving.|Не удалось сохранить. Скопируйте или скачайте отчёт перед выходом.|Сақталмады. Шықпас бұрын есепті көшіріп алыңыз немесе жүктеп алыңыз.",
  loadError:
    "Saved runs are unavailable. You can still test and export.|Сохранённые проверки недоступны. Можно продолжить и выгрузить отчёт.|Сақталған тексерулер қолжетімсіз. Тексеріп, есепті жүктеп алуға болады.",
  removeError:
    "Could not delete the saved run.|Не удалось удалить проверку.|Сақталған тексеруді жою мүмкін болмады.",
  resume: "Open|Открыть|Ашу",
  remove: "Delete|Удалить|Жою",
  blank: "New run|Новая проверка|Жаңа тексеру",
  manage: "Saved runs|Сохранённые проверки|Сақталған тексерулер",
  clearAll:
    "Delete all saved runs|Удалить все сохранённые проверки|Барлық сақталған тексерулерді жою",
  discard:
    "Discard unsaved changes?|Сбросить несохранённые изменения?|Сақталмаған өзгерістерден бас тартасыз ба?",
  deleted:
    "Deleted from this browser.|Удалено из браузера.|Браузерден жойылды.",
  report: "View report|Посмотреть отчёт|Есепті көру",
  notes: "Include notes|Включить заметки|Жазбаларды қосу",
  close: "Close|Закрыть|Жабу",
  download: "Download .txt|Скачать .txt|.txt жүктеп алу",
  note: "Optional note|Заметка по желанию|Жазба (міндетті емес)",
  marked: "steps reviewed|шагов отмечено|қадам белгіленді",
  realHint:
    "Follow these steps in your own app with test data. Record what you see here.|Выполните шаги в своём приложении на тестовых данных. Отметьте здесь результат.|Қадамдарды өз қолданбаңызда сынақ деректерімен орындап, нәтижесін осында белгілеңіз.",
  practiceHint:
    "Try the example, then mark each step yourself.|Попробуйте пример и самостоятельно отметьте результат каждого шага.|Мысалды қолданып көріңіз де, әр қадамның нәтижесін өзіңіз белгілеңіз.",
  try: "Try it|Попробуйте|Байқап көріңіз",
  full: "Open checklist|Открыть чек-лист|Тексеру тізімін ашу",
};
