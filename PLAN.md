# emp-ua-games-check — план / plan

## UA

### Призначення
Сторінка на `games.emp-ua.com` звіряє список ігор користувача з базою ігор сайту й показує, які з них мають
прямі чи ймовірні зв'язки з країною-агресором. Звірка йде **лише з базою сайту** — сторінка прямо вказує кількість
ігор у базі; ігри поза базою не скануються і не оцінюються.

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
- символіка Steam — лише там, де її вимагає сам Steam (офіційна кнопка входу на етапі 2).

### Етапи
1. **Вставка й файл** — повністю в браузері, без сервера й без входу.
2. **Вхід через Steam** (OpenID) — окремий Worker; див. розділ «Етап 2».

### Вхідні дані (етап 1)
- **Вставка**: по рядку — Steam App ID, посилання на сторінку гри в Steam (`/app/<id>`) або назва.
- **Файл**: збережена сторінка власної бібліотеки чи списку бажаного в Steam (`steamcommunity.com/my/games/?tab=all`, Ctrl+S →
  «Веб-сторінка, лише HTML»). Власник бачить свій список і за прихованого профілю. Файл читається в браузері
  й нікуди не надсилається.
- Обмеження: вставка — до 20 000 рядків; файл — до 50 МБ (бібліотека з 5000 ігор займає близько 20 МБ).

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
- Жодних мережевих запитів, крім завантаження індексу (CSP `connect-src 'self'`).
- Увесь введений текст виводиться лише як текст (`textContent`), ніколи як HTML.
- Нічого не зберігається: ні localStorage, ні cookies, ні аналітики введених даних.
- На сторінці — коротке пояснення: список не залишає браузер.

### Репозиторій
Лише код і md-логіка: без конфігів, ключів, згенерованих файлів і самого індексу. Розділ про ШІ — у README; історія версій — у CHANGELOG.md; ліцензія — GNU GPL v3.
Сайт підключає репозиторій як залежність: у приватній фазі — локальним шляхом для `npm run dev`;
після відкриття — `github:EMP-UA/emp-ua-games-check#<тег>`.

### Будова пакета
- `src/normalize.ts` — нормалізація назв; `src/paste.ts` — розбір вставки; `src/library.ts` — розбір файлу бібліотеки;
  `src/gameIndex.ts` — перевірка й читання індексу (невідома версія формату — помилка, неправильний запис —
  відкидається); `src/match.ts` — зіставлення й категорії; `src/index.ts` — публічний інтерфейс.
- `src/ui.ts` (`mountCheck`) і `src/strings.ts` — інтерфейс інструмента: форма вставки, вибір файлу, виведення
  результату; уся розмітка створюється через `textContent`, класи `egc-*`. Вигляд (CSS) задає сторінка сайту.
- Тести: `npm test` (вбудований `node --test`, Node ≥ 22.18, без залежностей); синтетичний індекс і сторінка
  бібліотеки генеруються в `test/fixtures.ts`.

### Підключення на сайті
- `games/src/components/CheckPage.astro` — тексти сторінки, CSP (`meta`, `connect-src 'self'`), стилі `.check-tool`
  і виклик `mountCheck`; сторінки `games/src/pages/check/` і `games/src/pages/en/check/`.
- Шапка має пункт «Перевірити свої ігри»; перемикач мови веде на ту саму сторінку іншою мовою; сторінки — у sitemap.

### Етап 2 (пізніше)
- Вхід через Steam OpenID із перевіркою `check_authentication`; офіційна кнопка «Sign in through Steam».
- Worker на маршруті `games.emp-ua.com/api/check`, `workers_dev = false`; єдиний секрет — ключ Steam Web API.
- Правило WAF (rate limiting) на шлях `/api/`; кеш відповіді за SteamID на годину.
- Коли Steam недоступний — повідомлення з пропозицією скористатися вставкою чи файлом.
- Перед етапом 2: Steam API Worker адмінки — маршрутом під `/admin/` (захист Cloudflare Access).

### Мова й обсяг виводу
- Сторінка двомовна від початку: `/` (українська) і `/en/` (англійська), як решта `games.emp-ua.com`.
- Виводиться лише рівень зв'язків; мітка підтримки України на цій сторінці не показується.


## EN

### Purpose
A page on `games.emp-ua.com` matches a user's game list against the site's games database and shows which games
have direct or probable ties to the aggressor state. Matching covers **the site database only** — the page states
the number of games in it; games outside the database are neither scanned nor assessed.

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
- Steam branding only where Steam itself requires it (the official sign-in button at stage 2).

### Stages
1. **Paste and file** — fully in the browser, no server and no sign-in.
2. **Sign in through Steam** (OpenID) — a separate Worker; see "Stage 2".

### Input (stage 1)
- **Paste**: one per line — a Steam App ID, a Steam store link (`/app/<id>`) or a title.
- **File**: a saved page of the account's own Steam library or wishlist (`steamcommunity.com/my/games/?tab=all`, Ctrl+S →
  "Webpage, HTML only"). The owner sees the list even with a private profile. The file is read in the browser and
  sent nowhere.
- Limits: paste — up to 20,000 lines; file — up to 50 MB (a 5,000-game library takes about 20 MB).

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
- No network requests other than loading the index (CSP `connect-src 'self'`).
- All input is rendered as text only (`textContent`), never as HTML.
- Nothing is stored: no localStorage, no cookies, no analytics of the input.
- The page briefly states that the list never leaves the browser.

### Repository
Code and md logic only: no configs, keys, generated files or the index itself. The AI section lives in the README.
The site uses the repository as a dependency: a local path for `npm run dev` while private,
`github:EMP-UA/emp-ua-games-check#<tag>` once public.

### Package layout
- `src/normalize.ts` — title normalisation; `src/paste.ts` — paste parsing; `src/library.ts` — library file parsing;
  `src/gameIndex.ts` — index validation and reading (an unknown format version is an error, a malformed entry is
  rejected); `src/match.ts` — matching and categories; `src/index.ts` — the public interface.
- `src/ui.ts` (`mountCheck`) and `src/strings.ts` — the tool interface: the paste form, the file picker and the
  result output; all markup is created through `textContent`, with `egc-*` classes. The site page provides the CSS.
- Tests: `npm test` (built-in `node --test`, Node ≥ 22.18, no dependencies); the synthetic index and library page are
  generated in `test/fixtures.ts`.

### Site wiring
- `games/src/components/CheckPage.astro` — the page texts, the CSP (`meta`, `connect-src 'self'`), the `.check-tool`
  styles and the `mountCheck` call; the pages `games/src/pages/check/` and `games/src/pages/en/check/`.
- The header has a "Check your games" item; the language switch leads to the same page in the other language; the
  pages are in the sitemap.

### Stage 2 (later)
- Steam OpenID sign-in verified with `check_authentication`; the official "Sign in through Steam" button.
- A Worker on the `games.emp-ua.com/api/check` route, `workers_dev = false`; the Steam Web API key is its only secret.
- A WAF rate-limiting rule on `/api/`; the response cached per SteamID for an hour.
- When Steam is unavailable, a message offering the paste or file option.
- Before stage 2: the admin Steam API Worker moves to a route under `/admin/` (Cloudflare Access protection).

### Language and output scope
- A bilingual page from the start: `/` (Ukrainian) and `/en/` (English), like the rest of `games.emp-ua.com`.
- Only the links level is shown; the Ukraine-support mark is not shown on this page.
