# Сайты и Telegram Mini Apps

Скилл `$telegram-mini-app-design` помогает спроектировать, собрать и проверить сайт или Telegram Mini App. Codex выбирает режим по задаче. Его можно указать и явно.

## Режим сайта

```text
$telegram-mini-app-design Режим сайта. Сделай адаптивный сайт студии керамики.
Покажи коллекции, дай выбрать глазурь и открыть отдельную страницу изделия.
При возврате сохрани фильтры. Проверь сайт на телефоне и компьютере.
```

[Сайт](skills/telegram-mini-app-design/references/website.md) и мини-апп используют один визуальный язык в духе Apple. Управление появляется на лёгком стекле, выбранный пункт отмечает подвижная линза, а детали открываются из своего источника. У сайта остаются обычные ссылки, история браузера, прокрутка и клавиатура. Лендинг бота с кнопкой «Открыть в Telegram» тоже относится к сайтам.

<img src="skills/telegram-mini-app-design/references/website-layout.jpg" width="900" alt="Программа фестиваля Тираж на компьютере и телефоне. Выбор дня и расписание остаются на первом экране.">

[Скачать демо «Тираж»](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/website-demo.html) &emsp; [Посмотреть переходы в MP4](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/website-motion.mp4)

Откройте скачанный HTML в браузере. Переключите день, выберите формат через фильтр и откройте событие. Добавьте его в закладки и вернитесь к программе. Демо работает без сервера.

[Стекло и переходы на сайтах](skills/telegram-mini-app-design/references/web.md) &emsp; [Фильтр и открытие события](skills/telegram-mini-app-design/references/website-interactions.jpg)

Для автономной страницы запустите команду из корня репозитория. Подставьте путь к своему файлу.

```sh
python skills/telegram-mini-app-design/scripts/audit.py index.html --site --matrix --out work/site-review
```

Для сайта из нескольких файлов передайте `--site-root` с путём к каталогу публичной сборки. Отчёт сохраните за его пределами. [Проверка сайта и примеры сценариев](skills/telegram-mini-app-design/references/website-checks.md).

## Режим мини-аппа

```text
$telegram-mini-app-design Режим мини-аппа. Собери каталог внутри Telegram.
```

[Режим Telegram](skills/telegram-mini-app-design/references/mini-app.md) учитывает WebApp SDK, жесты, безопасные отступы, белую и тёмную темы. Он подходит и для локального предпросмотра мини-аппа в браузере. Если нужны оба варианта, скилл разделяет точки входа и проверки.

[Открыть демо](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/reader-demo.html) &emsp; [Установка](#установка) &emsp; [Меню](#из-кнопки-в-меню) &emsp; [Кнопка в окно](#из-кнопки-в-окно) &emsp; [Смена темы](#смена-темы) &emsp; [Пример](#пример) &emsp; [Проверка интерфейса](#проверка-интерфейса) &emsp; [English](docs/english.md)

<p align="center">
  <img src="docs/booking.png" width="740" alt="Бронирование корта в белой и тёмной темах. Выбор длительности меняет итоговую стоимость.">
</p>

## Визуальный характер

При выборе поезда удобно сравнивать время и цены по колонкам. В подтверждении поездки важны маршрут, место и сумма. В библиотеке книги можно узнать по обложкам. Скилл предлагает сравнить две компоновки на одинаковых данных и проверить, как человек выбирает, видит результат и исправляет ошибку.

[Примеры в белой теме](skills/telegram-mini-app-design/references/composition-light.png) &emsp; [В тёмной теме](skills/telegram-mini-app-design/references/composition-dark.png) &emsp; [Разбор решений](skills/telegram-mini-app-design/references/composition.md)

[Выбор композиции](skills/telegram-mini-app-design/references/direction.md) &emsp; [Акцент и контраст](skills/telegram-mini-app-design/references/accent.md)

При [поиске по цифрам](skills/telegram-mini-app-design/references/match.md) совпадение выделяется мягким фоном даже через пробелы. После очистки запроса подсветка исчезает.

## Задачи и привычки

В [чек-листе](skills/telegram-mini-app-design/references/checklist.md) можно нажать на всю строку или отметить задачу пробелом. Галочка рисуется в два штриха. Задача переходит в начало выполненных и возвращается на прежнее место при отмене. Для последовательных шагов можно сохранить фиксированный порядок.

## Установка

Отправьте в Codex одно сообщение.

```text
$skill-installer установи скилл из https://github.com/skat111/miniapp-design-sdk/tree/main/skills/telegram-mini-app-design
```

Или скачайте [ZIP скилла](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/telegram-mini-app-design.zip) и распакуйте папку `telegram-mini-app-design` в `$CODEX_HOME/skills`. Если `CODEX_HOME` не задан, используйте `~/.codex/skills` на macOS и Linux или `%USERPROFILE%\.codex\skills` на Windows. Проверьте, что файл `SKILL.md` лежит сразу внутри папки скилла.

В следующем сообщении вызовите скилл по имени. Если в приложении остался старый список скиллов, откройте новый чат.

```text
$telegram-mini-app-design Собери прототип аренды номеров +888.
Покажи цену за день, минимальный срок и итог до подтверждения.
Сделай поиск, избранное и выбор срока в выдвижной панели.
Используй тестовые данные. Проверь обе темы и экран шириной 320 px.
```

Для ревью готового приложения можно начать с более узкой задачи.

```text
$telegram-mini-app-design Проверь экран каталога. Доступна ли последняя
строка над меню? Сохраняется ли позиция после возврата? Покажи проблемы
на скриншотах и повтори проверку после исправлений.
```

### Проверка установки

Попросите Codex открыть `SKILL.md` из установленной папки и запустить `python scripts/check_skill.py` из неё. Для этой проверки нужен Python 3.10 или новее. Она работает без интернета и проверяет метаданные, ссылки, импорты, шрифты, иконки и SDK. Для работы самого дизайна установка Python не нужна.

Проверка поведения компонентов описана в [руководстве по тестам](skills/telegram-mini-app-design/references/audit.md#native-interaction-checks). Примеры из папки `examples` доступны в репозитории. Архив скилла включает только материалы для Codex.

## Попробовать жесты

[Скачайте рассказы](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/reader-demo.html) и откройте HTML в браузере. Это автономное демо. В нём 16 миниатюр с векторными обложками.

- Откройте рассказ внизу списка. Экран вырастет из выбранной строки, обложка переместится на своё место, а название проявится из лёгкого размытия. Нажмите «Назад» или потяните от левого края, если жест доступен. Рассказ свернётся в ту же строку. [Как подключить переход для книги, номера или товара](skills/telegram-mini-app-design/references/detail.md)
- Проведите пальцем по стеклянной капсуле. Вернитесь к предыдущей вкладке, затем коснитесь её ещё раз. [Навигация](skills/telegram-mini-app-design/references/navigation.md)
- Пролистайте каталог вниз и немного вверх. Введите название. При появлении клавиатуры под поиском останутся результаты и доступная кнопка. [Поиск и клавиатура](skills/telegram-mini-app-design/references/viewport.md)
- Удерживайте обложку, доведите палец до «В избранное» и отпустите. Для мыши и клавиатуры рядом есть кнопка с тремя точками. [Контекстное меню](skills/telegram-mini-app-design/references/context.md)
- Уберите рассказ из избранного. Удержание приостанавливает таймер, свайп убирает сообщение, «Вернуть» отменяет действие. Проверьте анимации сердца, шестерёнки и стрелки. [Обратная связь](skills/telegram-mini-app-design/references/feedback.md)
- В настройках попробуйте [магнитный ползунок](skills/telegram-mini-app-design/references/lens.md). При сохранении в кнопке появятся индикатор и галочка. Для демонстрации ожидания загрузки добавьте `#slow` к адресу файла и перезагрузите страницу.

Демо хранит избранное и настройки в браузере. Запись настроек имитирует задержку ответа. Вибрация требует поддерживаемого клиента Telegram с подключённым SDK. При занятом системном жесте используйте кнопку возврата.

[Исходники и тесты](examples/reader) &emsp; [Проверка всех жестов](skills/telegram-mini-app-design/references/audit.md#native-interaction-checks)

## Шторка над картой

[Скачайте демо теннисных кортов](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/sheet-demo.html) и откройте файл в браузере. Нажмите на цену на карте. Потяните карточку вверх до середины и ещё раз вверх, чтобы развернуть страницу. Внизу шторка парит над картой, а наверху занимает всю рабочую область. Нажатие на ручку меняет высоту.

Нажмите «Выбрать время». Вторую шторку можно смахнуть вниз, закрыть нажатием на ручку, на область вокруг неё или клавишей Escape. Даты и время можно менять. Карта вымышленная, запись работает локально до перезагрузки.

[Как подключить шторку](skills/telegram-mini-app-design/references/sheet.md) &emsp; [Исходники демо](examples/sheet) &emsp; [Проверка жестов](skills/telegram-mini-app-design/scripts/test_sheet.py)

## Из кнопки в меню

[Открыть файл демо](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/flow-demo.html) &emsp; [Код и подключение](skills/telegram-mini-app-design/references/flow.md)

Скачайте HTML и откройте его в браузере. Нажмите на три точки, проведите пальцем до пункта и отпустите. Меню вырастет из кнопки и соберётся обратно. В демо также есть поиск, фильтр, настройка размера текста, добавление и подтверждение удаления. Данные вымышленные и сбрасываются при перезагрузке.

Если кнопка встроена в прокручиваемый список, задайте обёртке `data-flow="tap"` до создания меню. Тогда свайп с кнопки прокрутит список, а короткое нажатие откроет меню.

<img src="docs/flow.gif" width="390" alt="Три точки раскрываются в стеклянное меню и возвращаются в исходную форму">

Запись замедлена вдвое. В [демо](examples/flow) можно попробовать жест в обычном темпе. Для сборки автономного файла запустите `python examples/flow/build.py` из корня репозитория.

## Стеклянный переключатель и ползунок

В [демо заметок](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/flow-demo.html) нажмите **Аа**. Потяните ползунок, чтобы изменить размер букв. Зажмите переключатель «Жирный текст» и проведите пальцем в сторону. Под пальцем бегунок становится линзой. После отпускания он плавно возвращается к обычному размеру.

<img src="docs/lens.gif" width="390" alt="Изменение размера текста и переключение жирного начертания в заметках">

[Как подключить оба элемента](skills/telegram-mini-app-design/references/lens.md) &emsp; [Стили](skills/telegram-mini-app-design/assets/lens.css) &emsp; [Модуль](skills/telegram-mini-app-design/assets/lens.mjs)

## Сливающиеся кнопки

В плеере или редакторе историй потяните кнопку к соседней. Их края соединяются, значки остаются чёткими. После отпускания кнопки расходятся. Перетягивание не запускает действие. Доступны цветные кнопки, стекло поверх фото и тёмная панель с синей кнопкой.

[Подключить Drops](skills/telegram-mini-app-design/references/drops.md)

## Из кнопки в окно

«Забронировать» может раскрыть время и условия, а «Переименовать» — поле с текущим названием и кнопку сохранения. В примере тот же приём показан на оплате.

[Скачать автономное демо](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/grow-demo.html) &emsp; [Как подключить](skills/telegram-mini-app-design/references/grow.md) &emsp; [Исходники](examples/grow)

Нажмите **Оплатить**. Кнопка развернётся в окно заказа. Выберите **Привязать карту**, затем **Заполнить**. Подтвердите привязку и тестовую оплату. Окно свернётся обратно. Первые полсекунды после смены шага повторное нажатие не сработает.

<img src="docs/grow.gif" width="390" alt="Разворот кнопки оплаты, ввод тестовой карты и возврат к кнопке">

Демо работает локально. Для ручной проверки подойдёт только номер `4242 4242 4242 4242`, будущий срок и любые три тестовые цифры. Настоящие реквизиты не вводите. Отправки данных и списаний нет. Команда `python examples/grow/build.py` собирает HTML из исходников.

## Смена темы

В [демо](https://github.com/skat111/miniapp-design-sdk/releases/latest/download/grow-demo.html) нажмите на луну или солнце. Новая тема расходится от кнопки по экрану, повторное нажатие разворачивает волну. В браузере при запуске используется системная тема. С подключённым Telegram SDK демо получает тему от клиента и плавно реагирует на её смену. Если в системе включено уменьшение движения, палитра меняется сразу. [Как подключить](skills/telegram-mini-app-design/references/theme.md)

## Заголовки вкладок

Когда нижняя капсула уже показывает «Избранное», сверху можно сразу вывести сохранённое. Проверка подскажет, где заголовок повторяет активную вкладку. Название конкретного объекта, дату или объяснение пустого списка оставляем.

## Каталоги и цены

Скилл проверяет, по чему человек выбирает товар. Общий тариф можно показать один раз рядом со списком. Разные цены, минимальные сроки и исключения остаются у конкретных позиций. Сохранение локального расчёта занимает одно нажатие с возможностью отмены.

[Правила и примеры](skills/telegram-mini-app-design/references/catalog.md) &emsp; [Стили строк](skills/telegram-mini-app-design/assets/catalog.css)

## Что входит

| Задача | Материалы |
| --- | --- |
| Выбрать структуру экрана и убрать лишнее | [Девять типов приложений](skills/telegram-mini-app-design/references/products.md) и [разбор визуального шума](skills/telegram-mini-app-design/references/deslop-ui.md) |
| Настроить кириллицу, суммы, отступы и пустые состояния | [Типографика и композиция](skills/telegram-mini-app-design/references/craft.md), шрифты Onest, Golos Text и Manrope |
| Сделать стеклянные кнопки, переключатели и плавающее меню | [Liquid Glass и Heroicons](skills/telegram-mini-app-design/references/glass.md), компоненты React и стили CSS |
| Продумать жесты и переходы | [Движение и обратная связь](skills/telegram-mini-app-design/references/interaction.md), [поиск примеров Open UI](skills/telegram-mini-app-design/references/open-ui.md) |
| Учесть поведение Telegram | [WebApp SDK](skills/telegram-mini-app-design/references/telegram.md), безопасные области, кнопка «Назад» и смена темы |
| Проверить плавность и стикеры | [Адаптация эффектов и TGS](skills/telegram-mini-app-design/references/performance.md), остановка анимаций вне экрана и режим сокращённого движения |

В проект достаточно перенести нужные компоненты и их зависимости. Анимированные стикеры берутся из материалов проекта. В дистрибутив они не входят.

## Пример

Скачайте репозиторий и откройте [examples/booking/index.html](examples/booking/index.html) в браузере. Сборка не требуется. Выберите время, затем смените день. Прежнее время сбросится, и кнопка подтверждения станет доступна только после нового выбора. Пример использует демонстрационные данные и не отправляет заявки.

## Проверка интерфейса

Python и Playwright нужны для автоматической проверки. Запустите команды из корня репозитория в отдельном окружении Python 3.10+.

```sh
python -m pip install playwright pillow
python -m playwright install chromium webkit
python skills/telegram-mini-app-design/scripts/check_skill.py --browser chromium
python skills/telegram-mini-app-design/scripts/check_skill.py --browser webkit
python examples/sheet/build.py
python examples/sheet/test_demo.py
python examples/reader/build.py
python examples/reader/test_reader.py
python skills/telegram-mini-app-design/scripts/audit.py examples/booking/index.html --flows examples/booking/flows.json --matrix --out work/review
```

Откройте `work/review/index.html`. В отчёте будут снимки в двух темах, результаты действий и замечания. Аудитор проверяет, в частности, размер кнопок, перекрытия, читаемость текста на простом фоне и итог после нажатия. Стекло и сложные подложки оцениваются по снимкам. Клавиатуру, вибрацию и системные жесты проверяйте отдельно в Telegram на устройстве.

[Формат сценариев и разбор результатов](skills/telegram-mini-app-design/references/audit.md) &emsp; [Готовые сценарии](examples/booking/flows.json) &emsp; [Инструкции скилла](skills/telegram-mini-app-design/SKILL.md)

Раздел Art direction показывает образцы цветов текстовых кнопок и отмечает повторяющиеся широкие действия в соседних строках. Сравните их на снимках и решите, что стоит поменять. Сами по себе эти наблюдения не снижают оценку.

## Источники и лицензии компонентов

- [Liquid Glass](https://github.com/bilalgursen/liquid-glass), [MIT](skills/telegram-mini-app-design/assets/liquid-glass/LICENSE)
- [Heroicons](https://heroicons.com/), [MIT](skills/telegram-mini-app-design/assets/heroicons/LICENSE)
- [Deslop UI](https://github.com/gwevans/skills), [MIT](skills/telegram-mini-app-design/references/LICENSE-deslop-ui.txt)
- Onest, Golos Text, Manrope, [SIL Open Font License](skills/telegram-mini-app-design/assets/fonts/OFL.txt)
- [Telegram WebApp SDK](https://telegram.org/js/telegram-web-app.js?65), [Документация Telegram](https://core.telegram.org/bots/webapps)
- Знак Visa в примере обозначает сеть тестовой карты. Демонстрация не подключена к Visa.
- [Open UI](https://github.com/21ar/open-ui) используется как каталог примеров. Записи сторонних приложений не включены.
