# emp-ua-games-check — план / plan

## UA

### Призначення
Сторінка на `games.emp-ua.com` звіряє список ігор користувача з базою ігор сайту й показує, які з них мають
прямі чи ймовірні зв'язки з країною-агресором. Звірка йде **лише з базою сайту** — сторінка прямо вказує кількість
ігор у базі; ігри поза базою не скануються. Єдиний виняток — ширша перевірка за службовим каталогом (розділ «Ширша
перевірка за розробником і видавцем»): ігри каталогу оцінюються лише за їхніми компаніями й показуються окремо.

### Позиція щодо Steam і Valve
Інструмент і сторінка — **не реклама Steam**. Steam використовується лише як джерело списку ігор, бо саме там
бібліотеки більшості гравців. Мета — допомогти гравцеві свідомо обмежити гроші, що йдуть компаніям зі зв'язками
з країною-агресором, і фільтрувати такий вміст.

Сторінка й README прямо вказують, що сама Valve у базі має **підтверджені зв'язки** (`direct`): Steam продовжує працювати
в країні-агресорі, ігри Valve там продаються, а компанія бере участь у заходах там (підстава й джерела — у
поясненні до ігор Valve в таблиці бази; посилання — на таблицю з фільтром за розробником Valve на
`games.emp-ua.com`).

Наслідки для інтерфейсу:
- жодних посилань на крамницю Steam, реферальних посилань чи закликів купувати;
- символіка Steam — лише стандартна кнопка «Sign in through Steam» (етап 2): для сайтів із входом через Steam Valve
  просить використовувати одну зі своїх кнопок (розділ «Valve Brand and Links» на steamcommunity.com/dev).

### Етапи
1. **Вставка й файл** — повністю в браузері, без сервера й без входу.
2. **Вхід через Steam** (OpenID) — окремий Worker; див. розділ «Етап 2».

### Вхідні дані (етап 1)
- **Вставка**: по рядку — Steam App ID, посилання на сторінку гри в Steam (`/app/<id>`) або назва. Рядок, кожна
  частина якого (через кому, крапку з комою чи пробіл) — App ID або посилання, ділиться на окремі ігри; будь-який інший
  рядок — одна назва (назви самі містять коми й пробіли: «Papers, Please»).
- **Файл**: збережена сторінка власної бібліотеки чи списку бажаного в Steam (`steamcommunity.com/my/games/?tab=all`, Ctrl+S →
  «Веб-сторінка, лише HTML»). Власник, увійшовши у свій акаунт Steam, бачить свій список і за прихованого
  профілю (без входу прихований профіль його не показує). Файл читається в браузері
  й нікуди не надсилається.
- Обмеження: вставка — до 20 000 ігор (рядок зі списком App ID — за кількістю частин); файл — до 50 МБ (бібліотека з 5000 ігор займає близько 20 МБ).

### Розбір файлу бібліотеки
Сторінка вбудовує дані в об'єкт `window.SSR`: поле `renderContext.queryData` — JSON-рядок зі станом запитів
(`queries`). Список ігор акаунта — запит із `queryKey[0] === "OwnedGames"`; `state.data` — масив записів,
з яких беруться лише `appid` і `name`. Решта даних сторінки (SteamID, час у грі тощо) не читається й не виводиться.
Перевірено на бібліотеці з 5032 ігор: розібрано 5032 унікальні записи, що збігається з лічильником Steam.
Список бажаного (сторінка крамниці Steam, той самий елемент `valve-ssr-data`) — запит `WishlistSortedFiltered`,
`state.data.items` — записи з `appid` без назв; назви є лише в запитах `StoreItem` (`default_info`) для перших показаних
ігор і додаються, коли є. Перевірено на списку з 10 170 ігор: розібрано всі 10 170.
Формат внутрішній і може змінитися: якщо запит `OwnedGames` не знайдено, сторінка повідомляє про це
й пропонує вставку. Тести використовують синтетичний зразок, який генерує сам код тестів.

### Індекс бази
Генерується під час збірки `games.emp-ua.com` у репозиторії сайту (там є колекції й `utils/ruStance.ts`);
цей репозиторій містить лише логіку зіставлення й інтерфейс, що читають індекс. Формат:

```json
{ "v": 1, "built": "YYYY-MM-DD", "count": 331,
  "games": [ { "t": "Назва", "te": "English title", "id": "123", "l": "direct", "d": "Розробник", "p": "Видавець", "q": "slug", "u": 1 } ] }
```

- `built` — дата даних, а не збірки: найпізніша дата перевірки позиції (`ruChecked`) серед ігор і компаній бази, тож
  перезбирання сайту з інших причин дату не змінює.
- Лише ігри без `hidden`.
- `l` (рівень зв'язків) — підсумкова мітка гри з `resolveRu` (та сама, що в таблиці бази), і лише коли вона
  дозволена до показу (`public`); інакше `l` відсутнє.
- `q` — значення параметра `?game=` для посилання на картку гри в таблиці бази.
- `u` — 1, коли збір даних про зв'язки гри триває (позицію якоїсь компанії ще не перевірено або титрів гри від 2022 року
  ще не досліджували); та сама позначка «Збір даних триває», що в таблиці бази, зі спільного модуля
  `src/utils/dataCompleteness.ts` сайту.
- Без нотаток, джерел, цін, приміток редактора й прихованих записів.

### Категорії виводу
1. Підтверджені зв'язки (`direct`; підписи категорій ті самі, що в таблиці бази).
2. Ймовірні зв'язки.
3. Збір даних триває — `l` відсутнє або `l = none` з `u`: «не виявлено» без завершеного збору даних не показується.
4. Зв'язків не виявлено — `l = none` без `u`.
5. Немає в базі — лише кількість і список, без оцінки.

У категоріях 1–2 гра з `u` має коротку позначку «збір даних триває»: виявлені зв'язки від неповноти даних не зникають.

У кожному рядку: назва (посилання на картку гри в таблиці бази), розробник і видавець — **простим текстом, без
зовнішніх посилань**. Посилань на крамниці чи сторінки компаній немає.

### Зіставлення
- Спершу точний збіг за App ID.
- Далі — за нормалізованою назвою (`t` і `te`): регістр, знаки ™®©, пунктуація й пробіли.
  Збіг за назвою позначається «за назвою»; якщо назві відповідає кілька ігор бази, показуються всі.
- Гра з App ID, якого в базі немає (запис файлу бібліотеки), за назвою зіставляється лише з іграми бази **без** App ID
  (ігри на інших платформах). Гра бази з власним App ID за назвою з іншим App ID не зіставляється: однакову назву
  мають різні ігри (оригінал і рімейк з окремими App ID).
- Нормалізація назви, крім регістру, ™®© і пунктуації, прибирає апострофи всіх видів (зокрема ʼ) і невидимі символи
  та зводить повноширинні знаки до звичайних (NFKC).
- Нечіткого (fuzzy) пошуку немає — щоб не було хибних збігів.

### Безпека сторінки
- Жодних мережевих запитів, крім завантаження індексу й службового каталогу (CSP `connect-src 'self'`).
- Увесь введений текст виводиться лише як текст (`textContent`), ніколи як HTML.
- Нічого не зберігається: ні localStorage, ні cookies, ні аналітики введених даних.
- На сторінці — коротке пояснення: список не залишає браузер; під ним розгортуваний блок «Як переконатися…»:
  відкритий код цього репозиторію, вкладки «Джерела» й «Мережа» в інструментах розробника (під час перевірки — лише
  `check-index.json` і, за потреби, `check-catalog.json`, без даних користувача) і політика `connect-src 'self'`.

### Репозиторій
Лише код і md-логіка: без конфігів, ключів, згенерованих файлів і самого індексу. Розділ про ШІ — у README; історія версій — у CHANGELOG.md; ліцензія — GNU GPL v3.
Сайт підключає репозиторій як залежність: у приватній фазі — локальним шляхом для `npm run dev`;
після відкриття — `github:EMP-UA/emp-ua-games-check#<тег>`.

### Будова пакета
- `src/normalize.ts` — нормалізація назв; `src/paste.ts` — розбір вставки; `src/library.ts` — розбір файлу бібліотеки;
  `src/gameIndex.ts` — перевірка й читання індексу (невідома версія формату — помилка, неправильний запис —
  відкидається); `src/match.ts` — зіставлення й категорії; `src/catalog.ts` — службовий каталог (перевірка, читання,
  зіставлення); `src/index.ts` — публічний інтерфейс.
- `src/ui.ts` (`mountCheck`) і `src/strings.ts` — інтерфейс інструмента: форма вставки, вибір файлу, виведення
  результату; уся розмітка створюється через `textContent`, класи `egc-*`. Вигляд (CSS) задає сторінка сайту.
- Тести: `npm test` (вбудований `node --test`, Node ≥ 22.18, без залежностей); синтетичний індекс і сторінка
  бібліотеки генеруються в `test/fixtures.ts`.

### Ширша перевірка за розробником і видавцем
- Службовий каталог — ігри, яких немає в базі, але хоча б один розробник чи видавець яких уже має позицію в базі
  компаній. Ігри, чиї компанії позиції не мають, до каталогу не потрапляють: каталог не обіцяє, що ці ігри колись
  увійдуть до бази.
- Сайт тримає сам каталог (App ID, назва, розробники й видавці як у Steam) у своєму закритому репозиторії, а під час
  збірки публікує `/check-catalog.json`: позиції компаній рахує та сама функція `resolveRu`, що й для таблиці бази; ігри,
  що вже є в базі, відкидаються. Формат:

```json
{ "v": 1, "built": "YYYY-MM-DD", "updated": "YYYY-MM-DD", "count": 1120,
  "c": [ { "n": "Компанія", "l": "direct", "f": "dev=Компанія" } ],
  "games": [ { "id": "123", "t": "Назва в Steam", "l": "probable", "d": [0], "p": [1] } ] }
```

  `c` — компанії (кожна один раз): `n` — назва як у Steam; `l` — рівень зв'язків компанії, лише коли його дозволено
  показувати (відсутній — «не досліджено»); `f` — фільтр таблиці бази (`dev=…` / `pub=…`), коли компанія є в таблиці.
  `games`: `l` — рівень гри (найгірший серед її компаній), `d` / `p` — номери розробників і видавців у `c`;
  `updated` — дата каталогу, `built` — дата збірки.
- Каталог завантажується лише тоді, коли у списку є ігри поза базою; перевіряється так само, як індекс.
- Зіставлення — лише для ігор, яких немає в базі: за App ID; за нормалізованою назвою — лише для рядків без App ID.
- Результат — окремий розділ після категорій бази: вступ (що це за список, скільки в ньому ігор і станом на яку дату,
  що самі ігри не досліджувались) і блоки за рівнем гри; у рядку — назва (без посилання: гри немає в базі), App ID,
  розробники й видавці з рівнем кожного; компанія з `f` — посилання на таблицю бази з фільтром. Ігри, яких немає ні в
  базі, ні в каталозі, — окремим списком без оцінки.
- Рядок над формою: «Ігор у базі: N (оновлено …). Ще оцінено за відомими розробниками й видавцями: M.» — кількість і
  дату каталогу сайт передає в `mountCheck` під час збірки.

### Підключення на сайті
- `games/src/components/CheckPage.astro` — тексти сторінки, CSP (`meta`, `connect-src 'self'`), стилі `.check-tool`
  і виклик `mountCheck`; сторінки `games/src/pages/check/` і `games/src/pages/en/check/`.
- Шапка має пункт «Перевірити свої ігри»; перемикач мови веде на ту саму сторінку іншою мовою; сторінки — у sitemap.

### Етап 2 (v1.2.0)
- Вхід через Steam OpenID із перевіркою `check_authentication`; офіційна кнопка «Sign in through Steam». Вхід лише
  підтверджує SteamID (пароль вводиться на сайті Steam); список ігор Worker отримує через Steam Web API
  (`IPlayerService/GetOwnedGames`, `skip_unvetted_apps=false`) — лише за відкритих «Подробиць ігор» профілю; з
  безкоштовних ігор Steam віддає лише ті, у які гравець грав, а ігор, позначених як приватні, не віддає зовсім (список
  такий, яким його бачать інші). Повний список і список бажаного дає файл.
- Worker на маршруті `games.emp-ua.com/api/*`, `workers_dev = false`, окремий від Worker статичного сайту; єдиний
  секрет — ключ Steam Web API (лише в налаштуваннях Cloudflare). Код Worker — у цьому репозиторії, тека `worker/`,
  щоб кожен міг перевірити, що відбувається з його SteamID.
- Захист ключа: виклик `GetOwnedGames` лише після підтвердженого Steam входу (відповідь OpenID одноразова), тож кожен
  витрачений виклик вимагає справжнього входу в Steam; добова межа на весь сайт — 20 000 викликів (після неї вхід
  вимкнено до наступної доби з порадою скористатися файлом чи вставкою); правило WAF (rate limiting) на шлях `/api/`.
- Без кешу й без збереження: Worker не зберігає ні SteamID, ні список ігор і не ставить cookies. Після входу проміжна
  сторінка кладе список App ID у `sessionStorage` вкладки й відкриває сторінку перевірки, яка відразу читає й видаляє
  його; далі звірка йде в браузері, як для файлу.
- Коли Steam недоступний чи профіль приховано — повідомлення з пропозицією скористатися вставкою чи файлом.
- Перед етапом 2: запит даних гри зі Steam для адмінки сайту — функція Cloudflare Pages під `/admin/` за Cloudflare Access,
  з власною перевіркою токена Access; окремої публічної адреси на `workers.dev` для нього немає.
- Лічильник виконаних перевірок — неважливий для роботи, лише статистика: після кожної успішної перевірки сторінка
  надсилає на `/api/` тільки позначку «перевірку виконано» (без списку, App ID чи SteamID); показується одним тихим рядком
  («Перевірок виконано: N»). Той самий Worker і ліміти запитів, що й для входу; число зберігається в тому самому
  Durable Object, що й добова межа (лише число, без жодних даних про людей); позначку приймає лише запит зі сторінки
  цього ж сайту; текст про приватність на сторінці й у README змінюється відповідно.

### Мова й обсяг виводу
- Сторінка двомовна від початку: `/` (українська) і `/en/` (англійська), як решта `games.emp-ua.com`.
- Виводиться лише рівень зв'язків; мітка підтримки України на цій сторінці не показується.


## EN

### Purpose
A page on `games.emp-ua.com` matches a user's game list against the site's games database and shows which games
have direct or probable ties to the aggressor state. Matching covers **the site database only** — the page states
the number of games in it; games outside the database are not scanned. The one exception is the wider check by the
service catalogue (see "Wider check by developer and publisher"): catalogue games are assessed by their companies only
and shown separately.

### Position on Steam and Valve
The tool and the page are **not a promotion of Steam**. Steam serves only as the source of the game list, since
that is where most players' libraries are. The aim is to help players knowingly limit the money that goes to
companies with ties to the aggressor state, and to filter such content.

The page and the README state plainly that Valve itself has **confirmed ties** (`direct`) in the database: Steam keeps operating
in the aggressor state, Valve's games are sold there, and the company takes part in events there (the basis and
sources are in the explanation for Valve's games in the database table; the link points to the table filtered by
the developer Valve on `games.emp-ua.com`).

Consequences for the UI:
- no Steam store links, referral links or calls to buy;
- Steam branding only as the standard “Sign in through Steam” button (stage 2): Valve asks sites with Steam sign-in to
  use one of its buttons (the “Valve Brand and Links” section at steamcommunity.com/dev).

### Stages
1. **Paste and file** — fully in the browser, no server and no sign-in.
2. **Sign in through Steam** (OpenID) — a separate Worker; see "Stage 2".

### Input (stage 1)
- **Paste**: one per line — a Steam App ID, a Steam store link (`/app/<id>`) or a title. A line whose every part (split
  by commas, semicolons or spaces) is an App ID or a link is split into separate games; any other line is one title
  (titles contain commas and spaces themselves: “Papers, Please”).
- **File**: a saved page of the account's own Steam library or wishlist (`steamcommunity.com/my/games/?tab=all`, Ctrl+S →
  "Webpage, HTML only"). The owner, signed in to their Steam account, sees the list even with a private
  profile (without signing in, a private profile does not show it). The file is read in the browser and
  sent nowhere.
- Limits: paste — up to 20,000 games (a line listing App IDs counts by its parts); file — up to 50 MB (a 5,000-game library takes about 20 MB).

### Library file parsing
The page embeds its data in the `window.SSR` object: `renderContext.queryData` is a JSON string with the query
state (`queries`). The account's game list is the query with `queryKey[0] === "OwnedGames"`; `state.data` is an
array of records, of which only `appid` and `name` are read. The rest of the page data (SteamID, playtime, etc.)
is neither read nor shown. Verified on a 5,032-game library: 5,032 unique records parsed, matching Steam's counter.
The wishlist (a Steam store page with the same `valve-ssr-data` element) is the `WishlistSortedFiltered` query;
`state.data.items` holds records with `appid` and no titles; titles exist only in the `StoreItem` (`default_info`) queries
for the first games shown and are added when present. Verified on a 10,170-game wishlist: all 10,170 parsed.
The format is internal and may change: when no `OwnedGames` query is found, the page says so and offers the paste
option. Tests use a synthetic sample generated by the test code itself.

### Database index
Built during the `games.emp-ua.com` build in the site repository (which holds the collections and
`utils/ruStance.ts`); this repository holds only the matching logic and the UI that read the index. Format as above.

- `built` is the data date, not the build date: the latest stance check date (`ruChecked`) among the database's games
  and companies, so rebuilding the site for other reasons does not change it.
- Games without `hidden` only.
- `l` (links level) is the game's summary mark from `resolveRu` (the same as in the database table), and only when
  it may be shown publicly (`public`); otherwise `l` is absent.
- `q` is the `?game=` parameter value linking to the game's card in the database table.
- `u` is 1 when data collection on the game's ties is in progress (some company's stance is not checked yet, or the
  credits of a game from 2022 on have not been researched yet); the same "data collection in progress" mark as in the
  database table, from the site's shared module `src/utils/dataCompleteness.ts`.
- No notes, sources, prices, editor notes or hidden records.

### Output categories
1. Confirmed ties (`direct`; the category labels are the same as in the database table). 2. Probable ties. 3. Data collection in progress — `l` absent, or `l = none` with `u`: "none found"
is never shown while data collection is unfinished. 4. No ties found — `l = none` without `u`. 5. Not in the
database — count and list only, no assessment.

In categories 1–2 a game with `u` carries a short "data collection in progress" mark: ties already found do not
disappear because the data are incomplete.

Each row: title (link to the game's card in the database table), developer and publisher as **plain text, no
external links**. No links to stores or company pages.

### Matching
- Exact App ID match first.
- Then the normalised title (`t` and `te`): case, ™®© signs, punctuation and whitespace. A title match is labelled
  "by title"; when a title matches several database games, all of them are shown.
- A game with an App ID that is not in the database (a library file record) is matched by title only to database
  games **without** an App ID (games on other platforms). A database game with its own App ID is never matched by title
  to another App ID: different games share a title (an original and a remake with separate App IDs).
- Besides case, ™®© and punctuation, title normalisation removes apostrophes of every kind (including ʼ) and invisible
  characters, and folds full-width characters to regular ones (NFKC).
- No fuzzy search, to avoid false matches.

### Page security
- No network requests other than loading the index and the service catalogue (CSP `connect-src 'self'`).
- All input is rendered as text only (`textContent`), never as HTML.
- Nothing is stored: no localStorage, no cookies, no analytics of the input.
- The page briefly states that the list never leaves the browser; below it, a collapsible “How to make sure…” block:
  this repository's open code, the “Sources” and “Network” tabs of the developer tools (during a check only
  `check-index.json` and, when needed, `check-catalog.json`, with no user data) and the `connect-src 'self'` policy.

### Repository
Code and md logic only: no configs, keys, generated files or the index itself. The AI section lives in the README.
The site uses the repository as a dependency: a local path for `npm run dev` while private,
`github:EMP-UA/emp-ua-games-check#<tag>` once public.

### Package layout
- `src/normalize.ts` — title normalisation; `src/paste.ts` — paste parsing; `src/library.ts` — library file parsing;
  `src/gameIndex.ts` — index validation and reading (an unknown format version is an error, a malformed entry is
  rejected); `src/match.ts` — matching and categories; `src/catalog.ts` — the service catalogue (validation, reading,
  matching); `src/index.ts` — the public interface.
- `src/ui.ts` (`mountCheck`) and `src/strings.ts` — the tool interface: the paste form, the file picker and the
  result output; all markup is created through `textContent`, with `egc-*` classes. The site page provides the CSS.
- Tests: `npm test` (built-in `node --test`, Node ≥ 22.18, no dependencies); the synthetic index and library page are
  generated in `test/fixtures.ts`.

### Wider check by developer and publisher
- The service catalogue holds games that are not in the database but have at least one developer or publisher with a
  stance in the companies database. Games whose companies have no stance stay out: the catalogue does not promise these
  games will ever enter the database.
- The site keeps the catalogue itself (App ID, title, developers and publishers as in Steam) in its private repository
  and publishes `/check-catalog.json` at build time: company stances come from the same `resolveRu` function as the
  database table; games already in the database are left out. The format and fields are as in the UA block above.
- The catalogue is loaded only when the list holds games outside the database; it is validated like the index.
- Matching covers only games that are not in the database: by App ID; by normalised title only for lines without an App ID.
- The result is a separate section after the database categories: an introduction (what this list is, how many games it
  holds and as of which date, and that the games themselves were not researched) and blocks by the game's level; each
  row holds the title (no link: the game is not in the database), App ID, and the developers and publishers with each
  one's level; a company with `f` links to the database table filtered by it. Games in neither the database nor the
  catalogue form a separate list with no assessment.
- The line above the form: "Games in the database: N (updated …). Also assessed by known developers and publishers: M."
  — the site passes the catalogue count and date to `mountCheck` at build time.

### Site wiring
- `games/src/components/CheckPage.astro` — the page texts, the CSP (`meta`, `connect-src 'self'`), the `.check-tool`
  styles and the `mountCheck` call; the pages `games/src/pages/check/` and `games/src/pages/en/check/`.
- The header has a "Check your games" item; the language switch leads to the same page in the other language; the
  pages are in the sitemap.

### Stage 2 (v1.2.0)
- Steam OpenID sign-in verified with `check_authentication`; the official "Sign in through Steam" button. The sign-in
  only confirms the SteamID (the password is entered on Steam's site); the Worker gets the games list through the Steam
  Web API (`IPlayerService/GetOwnedGames`, `skip_unvetted_apps=false`), only when the profile's "Game details" are
  public; of the free games, Steam returns only those the player has played, and it never returns games marked as
  private (the list is as others see it). The full list and the wishlist come from the file.
- A Worker on the `games.emp-ua.com/api/*` route, `workers_dev = false`, separate from the static site's Worker; the
  Steam Web API key is its only secret (kept only in the Cloudflare settings). The Worker code lives in this repository,
  folder `worker/`, so anyone can check what happens to their SteamID.
- Key protection: `GetOwnedGames` is called only after a sign-in confirmed by Steam (an OpenID answer is single-use), so
  every key call spent requires a real Steam sign-in; a site-wide daily cap of 20,000 calls (past it the sign-in is off
  until the next day, with a suggestion to use the file or paste); a WAF rate-limiting rule on `/api/`.
- No cache and no storage: the Worker stores neither the SteamID nor the games list and sets no cookies. After the
  sign-in an intermediate page puts the App ID list into the tab's `sessionStorage` and opens the check page, which
  reads and deletes it at once; matching then runs in the browser, as for a file.
- When Steam is unavailable or the profile is private, a message offering the paste or file option.
- Before stage 2: the site admin's Steam game-data request is a Cloudflare Pages Function under `/admin/` behind
  Cloudflare Access, with its own Access token check; it has no separate public `workers.dev` address.
- A counter of checks performed — not needed for the tool to work, statistics only: after each successful check the page
  sends to `/api/` only a “check performed” mark (no list, App IDs or SteamID); it is shown as one quiet line
  (“Checks performed: N”). The same Worker and request limits as for the sign-in; the number is kept in the same
  Durable Object as the daily cap (a number only, with no data about people); a mark is accepted only from a page of
  this same site; the privacy text on the page and in the README changes accordingly.

### Language and output scope
- A bilingual page from the start: `/` (Ukrainian) and `/en/` (English), like the rest of `games.emp-ua.com`.
- Only the links level is shown; the Ukraine-support mark is not shown on this page.
