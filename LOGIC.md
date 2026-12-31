# EMP_UA Games Check — логіка й формати / logic and formats

## UA

### Призначення
Сторінка [games.emp-ua.com/check/](https://games.emp-ua.com/check/) звіряє список ігор користувача з базою ігор сайту
й показує, які з них мають підтверджені чи ймовірні зв'язки з країною-агресором. Звірка йде **лише з базою сайту**:
сторінка прямо вказує кількість ігор у базі, а ігри поза нею не скануються. Єдиний виняток — ширша перевірка за
службовим каталогом (розділ «Ширша перевірка за розробником і видавцем»): ігри каталогу оцінюються лише за їхніми
компаніями й показуються окремо. Виводиться лише рівень зв'язків; підтримку України видно в таблиці бази.

### Steam і Valve
Інструмент — **не реклама Steam**: Steam тут лише джерело списку ігор, бо саме там бібліотеки більшості гравців. Сама
Valve у базі має **підтверджені зв'язки** (`direct`); підстави й джерела — у поясненні до ігор Valve у таблиці бази.
- Жодних посилань на крамницю Steam, реферальних посилань чи закликів купувати.
- Єдиний елемент Steam — стандартна кнопка «Sign in through Steam»: для сайтів із входом через Steam Valve просить
  використовувати одну зі своїх кнопок (розділ «Valve Brand and Links» на steamcommunity.com/dev).

### Способи передати список
- **Вставка** — по рядку: Steam App ID, посилання на сторінку гри в Steam (`/app/<id>`) або назва. Рядок, кожна частина
  якого (через кому, крапку з комою чи пробіл) — App ID або посилання, ділиться на окремі ігри; будь-який інший рядок —
  одна назва (назви самі містять коми й пробіли: «Papers, Please»). До 20 000 ігор.
- **Файл** — збережена сторінка власної бібліотеки (`steamcommunity.com/my/games/?tab=all`) чи списку бажаного в Steam
  (Ctrl+S → «Веб-сторінка, лише HTML»), до 50 МБ. Власник, увійшовши у свій акаунт Steam, бачить на цих сторінках усі
  свої ігри, і за прихованого профілю теж. Файл читається в браузері й нікуди не надсилається.
- **Вхід через Steam** — бібліотека без збереження файлу (розділ «Вхід через Steam»).

### Розбір файлу зі Steam
- Обидві сторінки вбудовують дані в елемент `<script type="application/json" id="valve-ssr-data">`; його поле
  `renderContext.queryData` — JSON-рядок зі станом запитів сторінки (`queries`).
- Бібліотека — запит, у якого `queryKey[0] === "OwnedGames"`; `state.data` — масив записів з `appid` і `name`.
- Список бажаного — запит `WishlistSortedFiltered`; `state.data.items` — записи з `appid` без назв; назви є лише в
  запитах `StoreItem` (`default_info`) для перших показаних ігор і додаються, коли є.
- Беруться лише App ID і назви; решта даних сторінки (SteamID, час у грі тощо) не читається.
- Елемент шукається за ідентифікатором `valve-ssr-data`, а межі тегу — лише у вікні до 4096 символів довкола нього,
  тож час розбору лінійний за будь-якого вмісту файлу.
- Файл, збережений як «Веб-сторінка повністю», даних не містить: під час завантаження сторінки скрипт Steam видаляє цей
  елемент.
- Формат внутрішній для Steam і може змінитися. Кожна невідповідність дає окреме повідомлення, а не порожній результат:
  немає елемента з даними, дані пошкоджені, немає ні бібліотеки, ні списку бажаного, список порожній.

### Індекс бази
Сайт публікує `/check-index.json` під час збірки з тих самих даних і тією самою логікою, що й таблицю бази:

```json
{ "v": 1, "built": "YYYY-MM-DD", "count": 339,
  "games": [ { "t": "Назва", "te": "English title", "id": "123", "l": "direct", "d": "Розробник", "p": "Видавець", "q": "slug", "u": 1 } ] }
```

- `built` — дата даних: найпізніша дата перевірки позиції серед ігор і компаній бази.
- Лише ігри без `hidden`.
- `l` — підсумковий рівень зв'язків гри (той самий, що в таблиці бази), лише коли його дозволено показувати; інакше
  відсутнє.
- `q` — значення параметра `?game=` для посилання на картку гри в таблиці бази.
- `u` — 1, коли збір даних про зв'язки гри триває (та сама позначка «Збір даних триває», що в таблиці бази).
- Без нотаток, джерел, цін і прихованих записів.
- Індекс перевіряється перед використанням: невідома версія формату — помилка, запис із неправильним полем
  відкидається.

### Зіставлення
- Спершу точний збіг за App ID.
- Далі — за нормалізованою назвою (`t` і `te`). Нормалізація прибирає регістр, знаки ™®©, пунктуацію, апострофи всіх
  видів (зокрема ʼ) і невидимі символи та зводить повноширинні знаки до звичайних (NFKC). Збіг за назвою позначається
  «за назвою»; якщо назві відповідає кілька ігор бази, показуються всі.
- Гра з App ID, якого в базі немає, за назвою зіставляється лише з іграми бази **без** App ID (ігри на інших платформах):
  однакову назву мають різні ігри (оригінал і рімейк з окремими App ID).
- Нечіткого пошуку немає — щоб не було хибних збігів.

### Категорії результату
1. Підтверджені зв'язки (`direct`; підписи категорій ті самі, що в таблиці бази).
2. Ймовірні зв'язки.
3. Збір даних триває — `l` відсутнє або `l = none` з `u`: «не виявлено» без завершеного збору даних не показується.
4. Зв'язків не виявлено — `l = none` без `u`.
5. Немає в базі — лише кількість і список, без оцінки.

У категоріях 1–2 гра з `u` має позначку «збір даних триває»: виявлені зв'язки від неповноти даних не зникають. У рядку —
назва (посилання на картку гри в таблиці бази), App ID, розробник і видавець простим текстом, без зовнішніх посилань.

### Ширша перевірка за розробником і видавцем
- Службовий каталог — ігри, яких немає в базі, але хоча б один розробник чи видавець яких уже має позицію в базі
  компаній, і ігри з офіційною українською локалізацією, жодної компанії яких ще не досліджено. Сайт публікує каталог як
  `/check-catalog.json`:

```json
{ "v": 2, "built": "YYYY-MM-DD", "updated": "YYYY-MM-DD", "count": 1118,
  "c": [ { "n": "Компанія", "l": "direct", "f": "dev=Компанія" }, { "n": "Власник, Inc.", "l": "direct", "f": "co=vlasnyk" } ],
  "games": [ { "id": "123", "t": "Назва в Steam", "l": "probable", "d": [0], "p": [1] },
             { "id": "456", "t": "Назва в Steam", "l": "direct", "d": [2], "p": [2], "o": 2 },
             { "id": "789", "t": "Назва в Steam", "n": "Українська назва", "d": [3], "p": [3] } ] }
```

- `c` — компанії (кожна один раз; двічі, якщо для ролей розробника й видавця фільтри різні): `n` — назва як у Steam; `l` — рівень зв'язків компанії, лише коли його дозволено
  показувати (відсутній — «не досліджено»); `f` — фільтр таблиці бази, коли в таблиці є ігри компанії:
  - `dev=…` / `pub=…` — компанія є розробником чи видавцем гри таблиці (назва — як у Steam; таблиця знає й такі назви);
  - `co=…` — ідентифікатор запису компанії в базі компаній, коли самої компанії в таблиці немає, але є ігри її дочірніх
    компаній, або коли фільтр однієї ролі не охоплює всіх ігор компанії: таблиця показує ігри всіх компаній, у ланцюжку материнських компаній яких є цей запис;
  - `f` відсутнє — у таблиці немає ігор ні самої компанії, ні її дочірніх компаній; сторінка пояснює це окремо.
- `games`: `l` — рівень гри (найгірший серед її компаній, з урахуванням дати виходу гри, див. нижче);
  відсутній — гру не проаналізовано, а в каталозі вона є через офіційну українську; `d` / `p` — номери
  розробників і видавців у `c`.
  `n` — українська назва в Steam, коли вона є: пошук за назвою знаходить гру за будь-якою з двох, а рядок показує обидві.
- Дата виходу гри: якщо компанія має ймовірні зв'язки лише тому, що належить власникові з прямими зв'язками, гра, що
  вийшла в Steam уже після переходу компанії під цього власника, має прямі зв'язки — так само, як у базі ігор (там
  це рівень самої гри). Рівень підвищується лише тоді, коли дата виходу точно пізніша за дату переходу; інакше
  лишається рівень компанії. Таку гру позначає `o` — номер цієї компанії в `c`; у рядку результату пояснено, чому гра
  має підтверджені зв'язки, хоча біля компанії стоять ймовірні.
- `updated` — дата каталогу, `built` — дата збірки.
- Каталог завантажується лише тоді, коли у списку є ігри поза базою, і перевіряється так само, як індекс.
- Зіставлення — лише для ігор, яких немає в базі: за App ID; за нормалізованою назвою — лише для рядків без App ID.
- Гра без `l` має власну категорію «Є офіційна українська, гру не проаналізовано»: рядок показує її назву замість самого App ID,
  а висновку про зв'язки немає. Такі ігри рахуються окремо від оцінених (`unassessed` у параметрах `mountCheck`);
  їхня кількість і пояснення стоять у рядку над формою.
- Решта категорій — ті самі, що в базі: підтверджені зв'язки, ймовірні зв'язки, «Досліджено не всі компанії гри» і «Зв'язків не
  виявлено». Гра з `l = none` потрапляє до останньої лише тоді, коли в неї вказано й розробника, й видавця і всі вони
  мають рівень; якщо хоч одна компанія без рівня або `d` чи `p` порожнє — до передостанньої (у рядку — «не вказано в Steam»). Це визначає сам пакет за компаніями гри, окремого поля в каталозі немає.
  Для ігор із виявленими зв'язками рівень лишається, а недосліджені компанії позначено біля назви.
- Результат — окремий розділ після категорій бази; у рядку — назва (без посилання: гри немає в базі),
  App ID, розробники й видавці з рівнем кожного. Ігри, яких немає ні в базі, ні в каталозі, — окремим списком без
  оцінки.

### Вхід через Steam
Worker `worker/` на маршруті `games.emp-ua.com/api/*`, окремий від статичного сайту; адреси `workers.dev` і preview
вимкнено.
- `GET /api/steam/login?lang=uk|en` — перехід на сторінку входу Steam (OpenID 2.0). Пароль вводиться на сайті Steam;
  Steam повертає лише SteamID.
- `GET /api/steam/callback` — відповідь приймається лише після всіх перевірок: режим `id_res`, простір імен OpenID 2.0,
  сервер входу — Steam, адреса повернення — одна з адрес цього Worker, `claimed_id` і `identity` однакові й мають вигляд
  `https://steamcommunity.com/openid/id/<SteamID64>`, підписано всі потрібні поля, відповідь не старша за 5 хвилин, і
  сам Steam підтверджує підпис запитом `check_authentication`.
- Далі один виклик Steam Web API `IPlayerService/GetOwnedGames` (`include_appinfo`, `include_played_free_games`,
  `skip_unvetted_apps=false`). Steam віддає список лише за відкритих «Подробиць ігор» профілю й таким, яким його бачать
  інші: без ігор, позначених як приватні, і з безкоштовних — лише ті, у які гравець грав. Список бажаного так не
  отримати; повний список дає файл.
- `GET /api/steam/handoff.js` — скрипт проміжної сторінки. Worker відповідає проміжною сторінкою без вбудованих
  скриптів: дані лежать в елементі `<script type="application/json">`, а цей скрипт кладе їх у `sessionStorage` вкладки
  під ключем `emp-ua-games-check:steam` і відкриває сторінку перевірки; та читає запис і відразу видаляє його. Формат:
  `{ "v": 1, "ok": true, "games": [ { "id": 620, "n": "Назва" } ] }` або
  `{ "v": 1, "ok": false, "error": "cancelled" | "not-verified" | "private" | "empty" | "limit" | "unavailable" }`.
- Worker не зберігає ні SteamID, ні список ігор, не ставить cookies і не пише їх у журнали; кешу відповідей Steam немає.
- Захист ключа Steam Web API: виклик лише після входу, підтвердженого Steam (відповідь OpenID одноразова); добова межа
  на весь сайт — 20 000 викликів (Durable Object `SiteState`), після неї вхід вимкнено до наступної доби; частоту
  запитів до `/api/` обмежує правило WAF. Ключ — єдиний секрет і задається лише в налаштуваннях Worker у Cloudflare.
- Для кожної помилки (скасований чи непідтверджений вхід, прихований профіль, порожня бібліотека, межа, недоступний
  Steam) сторінка показує окреме повідомлення з порадою скористатися файлом чи вставкою.

### Лічильник перевірок
- Після кожного показаного результату (будь-яким способом) сторінка надсилає `POST /api/checks` без тіла — лише позначку
  «перевірку виконано», без списку, App ID чи SteamID. Позначку приймає лише запит зі сторінки цього ж сайту (заголовки
  `Origin` і `Sec-Fetch-Site`).
- `GET /api/checks` повертає `{ "checks": N }`: число кешується на краю Cloudflare до 5 хвилин, а браузер відповідь не
  кешує (`no-store`). На сторінці — один рядок «Перевірок виконано: N».
- Число зберігається в Durable Object `SiteState` разом із добовою межею входів; жодних даних про людей там немає.

### Безпека й приватність сторінки
- Вставка й файл обробляються лише в браузері й нікуди не надсилаються; localStorage і cookies не використовуються,
  `sessionStorage` — лише на мить для передачі списку після входу через Steam.
- Мережеві запити сторінки — лише `check-index.json`, `check-catalog.json` (коли у списку є ігри поза базою) і
  `/api/checks`; політика безпеки сторінки (`connect-src 'self'`) інших запитів не дозволяє. Вхід через Steam — звичайні
  переходи сторінками.
- Будь-який текст (ввід, назви з файлу чи зі Steam, дані індексу) виводиться лише як текст (`textContent`), ніколи як
  HTML.
- На сторінці — розгортуваний блок «Як переконатися, що список не покидає браузер»: відкритий код, вкладки «Джерела» й
  «Мережа» в інструментах розробника й політика `connect-src 'self'`.

### Будова пакета
- `src/normalize.ts` — нормалізація назв; `src/paste.ts` — розбір вставки; `src/library.ts` — розбір файлу зі Steam;
  `src/gameIndex.ts` — перевірка й читання індексу; `src/match.ts` — зіставлення й категорії; `src/catalog.ts` —
  службовий каталог; `src/steamHandoff.ts` — формат передачі після входу; `src/index.ts` — публічний інтерфейс.
- `src/ui.ts` (`mountCheck`) і `src/strings.ts` — інтерфейс інструмента двома мовами (українська й англійська); класи
  `egc-*`, вигляд (CSS) задає сторінка сайту.
- `worker/` — Worker входу через Steam і лічильника: `index.ts` (адреси), `openid.ts`, `steam.ts`, `handoff.ts`,
  `state.ts`; налаштування — `worker/wrangler.jsonc` (без секретів). Розгортає Cloudflare Workers Builds із цього
  репозиторію.
- Тести: `npm test` (вбудований `node --test`, Node ≥ 22.18, без залежностей); синтетичні зразки генерує сам код тестів.

## EN

### Purpose
The page [games.emp-ua.com/en/check/](https://games.emp-ua.com/en/check/) matches a user's game list against the site's
games database and shows which games have confirmed or probable ties to the aggressor state. Matching covers **the site
database only**: the page states the number of games in it, and games outside it are not scanned. The one exception is
the wider check by the service catalogue (see "Wider check by developer and publisher"): catalogue games are assessed by
their companies only and shown separately. Only the ties level is shown; support for Ukraine is in the database table.

### Steam and Valve
The tool is **not a promotion of Steam**: Steam serves here only as the source of the game list, since that is where
most players' libraries are. Valve itself has **confirmed ties** (`direct`) in the database; the basis and sources are in
the explanation for Valve's games in the database table.
- No Steam store links, referral links or calls to buy.
- The only Steam element is the standard “Sign in through Steam” button: Valve asks sites with Steam sign-in to use one
  of its buttons (the “Valve Brand and Links” section at steamcommunity.com/dev).

### Ways to provide a list
- **Paste** — one game per line: a Steam App ID, a link to a game's Steam page (`/app/<id>`) or a title. A line whose
  every part (separated by commas, semicolons or spaces) is an App ID or a link is split into separate games; any other
  line is one title (titles contain commas and spaces themselves: “Papers, Please”). Up to 20,000 games.
- **File** — a saved page of the account's own Steam library (`steamcommunity.com/my/games/?tab=all`) or wishlist
  (Ctrl+S → “Webpage, HTML only”), up to 50 MB. The owner, signed in to their Steam account, sees all their games on
  these pages, with a private profile too. The file is read in the browser and sent nowhere.
- **Sign-in through Steam** — the library without saving a file (see “Sign-in through Steam”).

### Steam file parsing
- Both pages embed their data in the `<script type="application/json" id="valve-ssr-data">` element; its
  `renderContext.queryData` field is a JSON string with the state of the page's queries (`queries`).
- The library is the query whose `queryKey[0] === "OwnedGames"`; `state.data` is an array of records with `appid` and
  `name`.
- The wishlist is the `WishlistSortedFiltered` query; `state.data.items` holds records with `appid` and no titles;
  titles exist only in the `StoreItem` (`default_info`) queries for the first games shown and are added when present.
- Only App IDs and titles are taken; the rest of the page data (SteamID, playtime, etc.) is never read.
- The element is found by its `valve-ssr-data` id, and the tag bounds only within a window of up to 4,096 characters
  around it, so parsing time is linear whatever the file content.
- A file saved as “Webpage, Complete” holds no data: Steam's script removes this element while the page loads.
- The format is internal to Steam and may change. Every mismatch gives its own message rather than an empty result: no
  data element, damaged data, neither a library nor a wishlist, an empty list.

### Database index
The site publishes `/check-index.json` during its build, from the same data and with the same logic as the database
table:

```json
{ "v": 1, "built": "YYYY-MM-DD", "count": 339,
  "games": [ { "t": "Назва", "te": "English title", "id": "123", "l": "direct", "d": "Developer", "p": "Publisher", "q": "slug", "u": 1 } ] }
```

- `built` is the data date: the latest stance check date among the database's games and companies.
- Games without `hidden` only.
- `l` is the game's summary links level (the same as in the database table), only when it may be shown publicly;
  otherwise absent.
- `q` is the `?game=` parameter value linking to the game's card in the database table.
- `u` is 1 when data collection on the game's ties is in progress (the same “data collection in progress” mark as in the
  database table).
- No notes, sources, prices or hidden records.
- The index is validated before use: an unknown format version is an error, an entry with a malformed field is rejected.

### Matching
- Exact App ID match first.
- Then the normalised title (`t` and `te`). Normalisation ignores case, ™®© signs, punctuation, apostrophes of every kind
  (including ʼ) and invisible characters, and folds full-width characters to regular ones (NFKC). A title match is
  labelled “by title”; when a title matches several database games, all of them are shown.
- A game with an App ID that is not in the database is matched by title only to database games **without** an App ID
  (games on other platforms): different games share a title (an original and a remake with separate App IDs).
- No fuzzy search, to avoid false matches.

### Result categories
1. Confirmed ties (`direct`; the category labels are the same as in the database table).
2. Probable ties.
3. Data collection in progress — `l` absent, or `l = none` with `u`: “no ties found” is never shown while data collection
   is unfinished.
4. No ties found — `l = none` without `u`.
5. Not in the database — count and list only, no assessment.

In categories 1–2 a game with `u` carries a “data collection in progress” mark: ties already found do not disappear
because the data are incomplete. Each row: the title (a link to the game's card in the database table), App ID,
developer and publisher as plain text, with no external links.

### Wider check by developer and publisher
- The service catalogue holds games that are not in the database but have at least one developer or publisher with a
  stance in the companies database, and games with an official Ukrainian localization none of whose companies has been
  researched yet. The site publishes the catalogue as `/check-catalog.json`:

```json
{ "v": 2, "built": "YYYY-MM-DD", "updated": "YYYY-MM-DD", "count": 1118,
  "c": [ { "n": "Company", "l": "direct", "f": "dev=Company" }, { "n": "Owner, Inc.", "l": "direct", "f": "co=owner" } ],
  "games": [ { "id": "123", "t": "Title on Steam", "l": "probable", "d": [0], "p": [1] },
             { "id": "456", "t": "Title on Steam", "l": "direct", "d": [2], "p": [2], "o": 2 },
             { "id": "789", "t": "Title on Steam", "n": "Ukrainian title", "d": [3], "p": [3] } ] }
```

- `c` lists companies (each once, or twice when the filters for the developer and publisher roles differ): `n` is the name as on Steam; `l` is the company's links level, only when it may be
  shown publicly (absent — “not researched”); `f` is the database table filter when the table holds the company's games:
  - `dev=…` / `pub=…` — the company is the developer or publisher of a table game (the name as on Steam; the table knows
    such names too);
  - `co=…` — the company's record id in the companies database, when the company itself is not in the table but games
    of its subsidiaries are, or when the filter of one role does not cover all of the company's games: the table shows the games of every company whose parent chain contains this record;
  - no `f` — the table holds no games of the company or its subsidiaries; the page explains this separately.
- `games`: `l` is the game's level (the worst among its companies, taking the game's release date into account, see
  below); absent — the game is not analysed and is in the catalogue for its official Ukrainian; `d` / `p` are indexes of the developers and publishers in `c`.
  `n` is the Ukrainian title on Steam, when there is one: a title lookup finds the game by either of the two, and the row shows both.
- Release date: when a company has probable ties only because it belongs to an owner with confirmed ties, a game
  released on Steam after the company came under that owner has confirmed ties — as in the games database (where this
  is the game's own level). The level is raised only when the release date is certainly later than the transfer date;
  otherwise the company's level stays. Such a game carries `o` — that company's index in `c`; the result row explains why
  the game has confirmed ties while the company shows probable ones.
- `updated` is the catalogue date, `built` the build date.
- The catalogue is loaded only when the list holds games outside the database, and is validated like the index.
- Matching covers only games that are not in the database: by App ID; by normalised title only for lines without an App
  ID.
- A game without `l` has its own category, “Official Ukrainian available, the game is not analysed”: the row shows its title
  instead of a bare App ID, with no conclusion about ties. Such games are counted separately from the assessed ones
  (`unassessed` in the `mountCheck` options); their number and an explanation are in the line above the form.
- The other categories are the same as in the database: confirmed ties, probable ties, “Not all of the game's companies are
  researched” and “No ties found”. A game with `l = none` gets into the last one only when both its developer and its
  publisher are listed and all of them have a level; if any company has none, or `d` or `p` is empty, it goes to the
  last but one (the row says “not listed on Steam”). The package derives this from the game's
  companies; the catalogue has no separate field for it. Games with ties found keep their level, and companies not
  researched are marked next to the name.
- The result is a separate section after the database categories; each row holds the title (no link: the
  game is not in the database), App ID, and the developers and publishers with each one's level. Games in neither the
  database nor the catalogue form a separate list with no assessment.

### Sign-in through Steam
The `worker/` Worker on the `games.emp-ua.com/api/*` route, separate from the static site; `workers.dev` and preview
URLs are disabled.
- `GET /api/steam/login?lang=uk|en` — the redirect to Steam's sign-in page (OpenID 2.0). The password is entered on
  Steam's site; Steam returns only the SteamID.
- `GET /api/steam/callback` — the answer is accepted only after every check: mode `id_res`, the OpenID 2.0 namespace,
  the sign-in server is Steam, the return address is one of this Worker's addresses, `claimed_id` and `identity` are
  equal and look like `https://steamcommunity.com/openid/id/<SteamID64>`, every required field is signed, the answer is
  no older than 5 minutes, and Steam itself confirms the signature through a `check_authentication` request.
- Then one Steam Web API call, `IPlayerService/GetOwnedGames` (`include_appinfo`, `include_played_free_games`,
  `skip_unvetted_apps=false`). Steam returns the list only when the profile's “Game details” are public, and as others
  see it: without games marked as private, and of the free games only those the player has played. The wishlist is not
  available this way; the full list comes from the file.
- `GET /api/steam/handoff.js` — the intermediate page script. The Worker answers with an intermediate page that has no
  inline scripts: the data sit in a `<script type="application/json">` element, and this script puts them into the
  tab's `sessionStorage` under the `emp-ua-games-check:steam` key and opens the check page, which reads the entry and
  deletes it at once. Format: `{ "v": 1, "ok": true, "games": [ { "id": 620, "n": "Title" } ] }` or
  `{ "v": 1, "ok": false, "error": "cancelled" | "not-verified" | "private" | "empty" | "limit" | "unavailable" }`.
- The Worker stores neither the SteamID nor the game list, sets no cookies and never logs them; Steam answers are not
  cached.
- Steam Web API key protection: a call only after a sign-in confirmed by Steam (an OpenID answer is single-use); a
  site-wide daily cap of 20,000 calls (the `SiteState` Durable Object), past which the sign-in is off until the next day;
  a WAF rule limits the request rate to `/api/`. The key is the only secret and is set only in the Worker settings in
  Cloudflare.
- Every error (a cancelled or unconfirmed sign-in, a private profile, an empty library, the cap, an unavailable Steam)
  gets its own message on the page, suggesting the file or paste option.

### Checks counter
- After every result shown (by any method) the page sends `POST /api/checks` with no body — only a “check performed”
  mark, with no list, App IDs or SteamID. A mark is accepted only from a page of this same site (the `Origin` and
  `Sec-Fetch-Site` headers).
- `GET /api/checks` returns `{ "checks": N }`: the number is cached at the Cloudflare edge for up to 5 minutes, while
  browsers do not cache the answer (`no-store`). The page shows one line, “Checks performed: N”.
- The number is kept in the `SiteState` Durable Object together with the daily sign-in cap; it holds no data about
  people.

### Page security and privacy
- The paste and the file are processed in the browser only and sent nowhere; localStorage and cookies are not used,
  and `sessionStorage` only for a moment to hand the list over after a Steam sign-in.
- The page's network requests are only `check-index.json`, `check-catalog.json` (when the list holds games outside the
  database) and `/api/checks`; the page's security policy (`connect-src 'self'`) allows no others. The Steam sign-in is
  ordinary page navigation.
- All text (input, titles from the file or from Steam, index data) is rendered as text only (`textContent`), never as
  HTML.
- The page has a collapsible “How to make sure your list never leaves the browser” block: the open code, the “Sources”
  and “Network” tabs of the developer tools, and the `connect-src 'self'` policy.

### Package layout
- `src/normalize.ts` — title normalisation; `src/paste.ts` — paste parsing; `src/library.ts` — Steam file parsing;
  `src/gameIndex.ts` — index validation and reading; `src/match.ts` — matching and categories; `src/catalog.ts` — the
  service catalogue; `src/steamHandoff.ts` — the handoff format after a sign-in; `src/index.ts` — the public interface.
- `src/ui.ts` (`mountCheck`) and `src/strings.ts` — the tool interface in two languages (Ukrainian and English);
  `egc-*` classes, the site page provides the look (CSS).
- `worker/` — the Steam sign-in and counter Worker: `index.ts` (addresses), `openid.ts`, `steam.ts`, `handoff.ts`,
  `state.ts`; settings in `worker/wrangler.jsonc` (no secrets). Deployed by Cloudflare Workers Builds from this
  repository.
- Tests: `npm test` (built-in `node --test`, Node ≥ 22.18, no dependencies); the test code generates its own synthetic
  samples.
