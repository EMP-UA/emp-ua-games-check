# EMP_UA Games Check

> UA: Перевірка списку ігор гравця за базою ігор EMP_UA (games.emp-ua.com): які ігри мають зв'язки з країною-агресором.
> EN: A check of a player's game list against the EMP_UA games database (games.emp-ua.com): which games have ties to the aggressor state.

[![Version](https://img.shields.io/github/v/release/EMP-UA/emp-ua-games-check?color=8A46C1)](https://github.com/EMP-UA/emp-ua-games-check/releases)
[![Node.js 22.18+](https://img.shields.io/badge/Node.js-22.18%2B-8A46C1.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-C989F3.svg)](https://www.typescriptlang.org/)
[![License: GPL v3](https://img.shields.io/badge/License-GPL%20v3-8A46C1.svg)](LICENSE)

---

## Про проєкт / About

**UA:** Логіка зіставлення й інтерфейс сторінки перевірки на [games.emp-ua.com/check/](https://games.emp-ua.com/check/). Гравець входить через Steam, вставляє список ігор або вибирає збережену сторінку своєї бібліотеки чи списку бажаного Steam, а сторінка показує, які з цих ігор мають у базі підтверджені чи ймовірні зв'язки з країною-агресором. Мета — допомогти свідомо обмежити гроші, що йдуть компаніям зі зв'язками з країною-агресором, і відфільтрувати такий вміст. Звірка йде **лише з базою сайту** і службовим каталогом автора (ширша перевірка за розробником і видавцем, див. нижче): інші ігри не скануються й не оцінюються, а сторінка прямо показує, скільки ігор у базі й у каталозі. Рівень зв'язків — та сама мітка, що й у таблиці бази: вона підсумовує дані про саму гру, її розробника й видавця.

**EN:** The matching logic and the interface of the check page at [games.emp-ua.com/en/check/](https://games.emp-ua.com/en/check/). A player signs in through Steam, pastes a game list or picks a saved page of their Steam library or wishlist, and the page shows which of these games have confirmed or probable ties to the aggressor state in the database. The aim is to help knowingly limit the money that goes to companies with ties to the aggressor state, and to filter such content. Matching covers **the site database only**, plus the author's service catalogue (the wider check by developer and publisher, see below): other games are neither scanned nor assessed, and the page states plainly how many games the database and the catalogue hold. The ties level is the same mark as in the database table: it sums up the data on the game itself, its developer and its publisher.

---

## 🧭 Steam і Valve / Steam and Valve

**UA:** Інструмент — не реклама Steam. Steam тут — лише джерело списку ігор, і це не вибір автора, а реальність ринку: Steam має майже монопольне становище серед крамниць ігор для ПК (проти Valve подано кілька антимонопольних позовів, зокрема в США та Великій Британії), тож саме там бібліотеки більшості гравців. Сама Valve у базі має **підтверджені зв'язки** з країною-агресором: Steam і далі працює там, ігри Valve там продаються, а компанія бере участь у заходах там. Підстави й джерела — у поясненні до [ігор Valve у таблиці бази](https://games.emp-ua.com/?dev=Valve). Сторінка перевірки — сторінка аналізу, тож посилань на крамницю Steam у ній немає; єдиний елемент Steam — стандартна кнопка «Sign in through Steam»: для сайтів із входом через Steam Valve просить використовувати одну зі своїх кнопок (розділ «Valve Brand and Links» на steamcommunity.com/dev).

**EN:** The tool is not a promotion of Steam. Steam serves here only as the source of the game list: it is not the author's choice but the reality of the market, since Steam holds a near-monopoly position among PC game stores (several antitrust lawsuits have been filed against Valve, including in the US and the UK), and that is where most players' libraries are. Valve itself has **confirmed ties** to the aggressor state in the database: Steam keeps operating there, Valve's games are sold there, and the company takes part in events there. The basis and sources are in the explanation for [Valve's games in the database table](https://games.emp-ua.com/en/?dev=Valve). The check page is an analysis page, so it has no links to the Steam store; the only Steam element is the standard “Sign in through Steam” button: Valve asks sites with Steam sign-in to use one of its buttons (the “Valve Brand and Links” section at steamcommunity.com/dev).

---

## 🔎 Можливості / Features

**UA:**

- **Вставка списку** — по одній грі в рядку: Steam App ID, посилання з `/app/<id>` або назва гри; App ID і посилання можна також писати в один рядок через кому, крапку з комою чи пробіл (рядок із назвою не ділиться: назви самі містять коми й пробіли). До 20 000 ігор; порожні рядки пропускаються, повтори зводяться в один запис, рядки, що не можуть бути грою, рахуються окремо.
- **Файл зі Steam** — збережена сторінка власної бібліотеки (`steamcommunity.com/my/games/?tab=all`) чи списку бажаного (Ctrl+S → «Веб-сторінка, лише HTML»), до 50 МБ. Власник, увійшовши у свій акаунт Steam у браузері, бачить свої списки й за прихованого профілю (без входу прихований профіль їх не показує). З даних сторінки (`valve-ssr-data` → `renderContext.queryData` → запит `OwnedGames` для бібліотеки чи `WishlistSortedFiltered` для бажаного) беруться лише App ID і назви ігор; решта не читається. Сторінка бібліотеки містить назви й App ID усіх ігор, а сторінка бажаного — App ID усіх ігор і назви лише перших показаних (решту назв Steam довантажує під час гортання); звірка йде за App ID, тож на результат це не впливає, а ігри поза базою з бажаного показуються здебільшого лише за App ID. Списки з тисяч ігор розбираються за частки секунди.
- **Вхід через Steam** — бібліотека акаунта без збереження файлу. Steam підтверджує лише номер профілю (SteamID) за протоколом OpenID, пароль вводиться на сайті Steam; Worker сайту (тека `worker/`) перевіряє відповідь Steam (`check_authentication`) і одним викликом Steam Web API (`IPlayerService/GetOwnedGames`) отримує App ID і назви ігор. Steam віддає список лише за відкритих «Подробиць ігор» профілю й лише таким, яким його бачать інші: без ігор, позначених як приватні, і без безкоштовних ігор, у які гравець не грав; повний список і список бажаного дає файл (власник, увійшовши у свій акаунт, бачить на сторінці бібліотеки всі свої ігри). Для прихованого профілю, скасованого входу, недоступного Steam чи вичерпаної добової межі — окремі повідомлення з порадою скористатися файлом чи вставкою.
- **Лічильник перевірок** — один тихий рядок «Перевірок виконано: N»; після кожної перевірки сторінка надсилає лише позначку «перевірку виконано», без списку, App ID чи SteamID.
- **Окремі повідомлення про помилки файлу** — файл, збережений як «Веб-сторінка повністю» (без даних), пошкоджені дані, інша сторінка чи змінений формат сторінки Steam, порожній список; жодна з них не дає мовчки порожнього результату.
- **Зіставлення** — спершу точний збіг за App ID, далі за нормалізованою назвою (українська й англійська назви з бази; регістр, ™®©, апострофи всіх видів, пунктуація й невидимі символи не враховуються). Нечіткого пошуку немає. Гра з файлу, App ID якої в базі немає, за назвою зіставляється лише з іграми бази без App ID (ігри на інших платформах), тож різні ігри з однаковою назвою (оригінал і рімейк) не плутаються.
- **Категорії результату** — підтверджені зв'язки, ймовірні зв'язки, збір даних триває, зв'язків не виявлено, немає в базі. «Не виявлено» не показується, поки збір даних про гру триває; виявлені зв'язки з позначкою «збір даних триває» не зникають. Збіг за назвою позначається окремо.
- **Рядок результату** — назва гри (посилання на її картку в таблиці бази), App ID, розробник і видавець простим текстом; у списку «Немає в базі» — назва чи рядок вводу та App ID, коли він є.
- **Ширша перевірка за розробником і видавцем** — ігри, яких немає в базі, звіряються зі службовим каталогом сайту (`/check-catalog.json`): ігри, розробник чи видавець яких уже має позицію в базі компаній, а також ігри з офіційною українською, яких ще не проаналізовано (для них сторінка показує назву без висновку про зв'язки). Самі ці ігри не досліджувались, тож результат іде окремим розділом: рівень гри — найгірший серед її компаній, а біля кожного розробника й видавця — його власний рівень або «не досліджено»; «зв'язків не виявлено» показується лише тоді, коли розробника й видавця гри вказано в Steam і всіх їх досліджено, інакше вона йде до категорії «Досліджено не всі компанії гри»; компанія, чиї ігри чи ігри її дочірніх компаній є в таблиці бази, — посилання на таблицю з фільтром за нею; гра, що вийшла вже після переходу компанії під власника з прямими зв'язками, має прямі зв'язки, як і в базі. Каталог завантажується лише тоді, коли у списку є ігри поза базою; збіг — за App ID, а для вставлених назв — за назвою тими самими правилами. Ігри, яких немає ні в базі, ні в каталозі, не оцінюються.
- **Двомовний інтерфейс** — українська й англійська.

**EN:**

- **List paste** — one game per line: a Steam App ID, a link containing `/app/<id>`, or a game title; App IDs and links may also share a line, separated by commas, semicolons or spaces (a line with a title is never split: titles contain commas and spaces themselves). Up to 20,000 games; empty lines are skipped, repeats collapse into one entry, and lines that cannot be a game are counted separately.
- **A file from Steam** — a saved page of the account's own library (`steamcommunity.com/my/games/?tab=all`) or wishlist (Ctrl+S → “Webpage, HTML only”), up to 50 MB. The owner, signed in to their Steam account in the browser, sees their lists even with a private profile (without signing in, a private profile does not show them). Only the App IDs and game titles are taken from the page data (`valve-ssr-data` → `renderContext.queryData` → the `OwnedGames` query for the library or `WishlistSortedFiltered` for the wishlist); nothing else is read. The library page holds the titles and App IDs of all games, while the wishlist page holds the App IDs of all games but the titles of only the first ones shown (Steam loads the other titles while scrolling); matching goes by App ID, so the result is not affected, and wishlist games outside the database are mostly shown by App ID only. Lists of thousands of games are parsed in a fraction of a second.
- **Sign-in through Steam** — the account library without saving a file. Steam confirms only the profile number (SteamID) over OpenID, and the password is entered on Steam's site; the site's Worker (the `worker/` folder) verifies Steam's answer (`check_authentication`) and gets the App IDs and game titles with one Steam Web API call (`IPlayerService/GetOwnedGames`). Steam returns the list only when the profile's “Game details” are public, and only as others see it: without games marked as private and without free games the player has not played; the full list and the wishlist come from the file (the owner, signed in to their account, sees all their games on the library page). A private profile, a cancelled sign-in, an unavailable Steam or a reached daily cap each get their own message suggesting the file or paste option.
- **Checks counter** — one quiet line “Checks performed: N”; after every check the page sends only a “check performed” mark, with no list, App IDs or SteamID.
- **Dedicated file error messages** — a file saved as “Webpage, Complete” (no data), damaged data, another page or a changed Steam page format, an empty list; none of them silently yields an empty result.
- **Matching** — first an exact App ID match, then a normalised title match (the database's Ukrainian and English titles; case, ™®©, apostrophes of every kind, punctuation and invisible characters are ignored). There is no fuzzy matching. A game from the file whose App ID is not in the database is matched by title only to database games without an App ID (games on other platforms), so different games sharing a title (an original and a remake) are never mixed up.
- **Result categories** — confirmed ties, probable ties, data collection in progress, no ties found, not in the database. “No ties found” is never shown while data collection on a game continues; ties already found stay in place with a “data collection in progress” tag. A title match is marked separately.
- **Result row** — the game title (a link to its card in the database table), App ID, developer and publisher as plain text; in the “Not in the database” list — the title or input line plus the App ID when there is one.
- **Wider check by developer and publisher** — games that are not in the database are matched against the site's service catalogue (`/check-catalog.json`): games whose developer or publisher already has a stance in the companies database, plus games with official Ukrainian that have not been analysed yet (for these the page shows the title with no conclusion about ties). These games themselves were not researched, so the result goes into a separate section: the game's level is the worst among its companies, and every developer and publisher shows its own level or “not researched”; “no ties found” is shown only when the game's developer and publisher are listed on Steam and all of them have been researched, otherwise the game goes to the “Not all of the game's companies are researched” category; a company whose games, or its subsidiaries' games, are in the database table links to the table filtered by it; a game released after the company came under an owner with confirmed ties has confirmed ties, as in the database. The catalogue is loaded only when the list holds games outside the database; matching goes by App ID, and for pasted titles by title under the same rules. Games in neither the database nor the catalogue are not assessed.
- **Bilingual interface** — Ukrainian and English.

### Вимоги / Requirements

**UA:** Node.js 22.18 або новіший; залежностей немає. Worker (`worker/`) розгортає Cloudflare Workers Builds із цього репозиторію; його налаштування — у `worker/wrangler.jsonc`, а єдиний секрет (ключ Steam Web API) задається лише в налаштуваннях Worker у Cloudflare. Тести (`npm test`) працюють на синтетичному зразку, який генерує сам код тестів (вигадані ігри, App ID і SteamID).

**EN:** Node.js 22.18 or newer; no dependencies. The Worker (`worker/`) is deployed by Cloudflare Workers Builds from this repository; its settings are in `worker/wrangler.jsonc`, and its only secret (the Steam Web API key) is set only in the Worker settings in Cloudflare. The tests (`npm test`) run on a synthetic sample generated by the test code itself (invented games, App IDs and SteamID).

---

## 🛡️ Технічна прозорість / Technical Transparency

**UA:**
- Список і файл обробляються лише в браузері гравця й нікуди не надсилаються; нічого не зберігається (ні localStorage, ні cookies).
- Вхід через Steam: Worker не зберігає ні SteamID, ні список ігор, не ставить cookies і не пише їх у журнали; кешу відповідей немає. Список повертається проміжною сторінкою в `sessionStorage` вкладки, і сторінка перевірки відразу його звідти видаляє; далі звірка йде в браузері, як для файлу.
- Ключ Steam Web API витрачається лише після входу, підтвердженого самим Steam (відповідь OpenID одноразова), тож кожен виклик вимагає справжнього входу в Steam; добова межа на весь сайт — 20 000 викликів; частоту запитів до `/api/` обмежує правило WAF.
- Мережеві запити — лише завантаження індексу бази й (коли у списку є ігри поза базою) службового каталогу (статичні файли того самого сайту) та лічильник перевірок `/api/checks` (читання числа й порожня позначка після перевірки); жодних даних гравця в них немає. Політика безпеки сторінки (`connect-src 'self'`) інших запитів не дозволяє.
- Будь-який текст — ввід, назви з файлу, дані індексу — виводиться лише як текст (`textContent`), ніколи як HTML.
- Індекс і каталог перевіряються перед використанням: невідома версія формату відхиляється, неправильні записи відкидаються.
- Переконатися в цьому можна самому: в інструментах розробника браузера (F12) на вкладці «Мережа» під час перевірки видно лише завантаження `check-index.json`, `check-catalog.json` (коли у списку є ігри поза базою) і запити `/api/checks` — без жодних даних гравця; код, який виконує сторінка, — на вкладці «Джерела», а код Worker — у теці `worker/`. Сторінка перевірки пояснює це в блоці «Як переконатися, що список не покидає браузер».
- У репозиторії немає ні індексу бази, ні каталогу, ні жодних даних гравців — лише код, логіка в md і відкритий перелік ігор з офіційною українською (`data/`).

**EN:**
- The list and the file are processed in the player's browser only and sent nowhere; nothing is stored (no localStorage, no cookies).
- Sign-in through Steam: the Worker stores neither the SteamID nor the game list, sets no cookies and never logs them; there is no response cache. The list comes back through an intermediate page into the tab's `sessionStorage`, and the check page deletes it from there at once; matching then runs in the browser, as for a file.
- The Steam Web API key is spent only after a sign-in confirmed by Steam itself (an OpenID answer is single-use), so every call requires a real Steam sign-in; the site-wide daily cap is 20,000 calls; a WAF rule limits the request rate to `/api/`.
- The only network requests load the database index and (when the list holds games outside the database) the service catalogue (static files on the same site), plus the checks counter `/api/checks` (reading the number and an empty mark after a check); none of them carries player data. The page's security policy (`connect-src 'self'`) allows no other requests.
- All text — input, titles from the file, index data — is rendered as text only (`textContent`), never as HTML.
- The index and the catalogue are validated before use: an unknown format version is refused, malformed entries are rejected.
- Anyone can verify this: in the browser developer tools (F12), the “Network” tab shows during a check only the downloads of `check-index.json`, `check-catalog.json` (when the list holds games outside the database) and the `/api/checks` requests — with no player data; the code the page runs is on the “Sources” tab, and the Worker code is in the `worker/` folder. The check page explains this in the “How to make sure your list never leaves the browser” block.
- The repository holds neither the database index, nor the catalogue, nor any player data — only code, logic in md and the open list of games with official Ukrainian (`data/`).

---

## 📊 Відкриті дані: ігри з офіційною українською / Open data: games with official Ukrainian

Файл / File: [`data/steam-ukrainian-games.json`](data/steam-ukrainian-games.json)

**UA:** Ігри Steam, для яких на сторінці крамниці заявлено українську, — той самий перелік, що на сторінці [«Офіційно українською»](https://games.emp-ua.com/ukrainian/). Це вивантаження на дату `exported`: ігри, які мають щонайменше `min_ukrainian_reviews` рецензій українською (0 — також ігри без таких рецензій), без програм. Назви полів — як у відповідях Steam, де такі поля там є.

| Поле | Зміст |
| --- | --- |
| `steam_appid`, `name` | App ID і назва в Steam |
| `name_ukrainian` | українська назва в Steam; поля немає, коли крамниця її не має |
| `release_date` | дата виходу в Steam (РРРР-ММ-ДД) |
| `developers`, `publishers` | розробники й видавці, як у Steam |
| `genres` | жанри Steam |
| `ukrainian` | `audio` — озвучення й текст, `text` — лише текст |
| `is_free` | чи гра безкоштовна |
| `ukrainian_reviews` | рецензії українською від усіх власників гри; перелік мов на сторінці Steam рахує лише покупки в Steam, тож там число може бути меншим |
| `collected` | дата збору (РРРР-ММ-ДД) |

- Перелік охоплює не всі такі ігри: їх відібрано за відкритим набором [Steam Games Dataset](https://huggingface.co/datasets/FronkonGames/steam-games-dataset) від FronkonGames (CC BY 4.0), а дані про кожну гру запитано в самого Steam. Найновіших ігор і тих, де українську додали нещодавно, тут може не бути.
- Українську вказує на сторінці гри розробник або видавець; хто робив переклад і якої він якості, з даних не видно.
- Рівнів зв'язків із країною-агресором у файлі немає: вони є на сайті.
- Ігри не відібрано за змістом, тож серед них є й ігри для дорослих.
- Дані подано «як є», їхнє джерело — Steam. Ліцензія GPL v3 стосується коду, а не цих даних; проєкт не пов'язаний із Valve.

**EN:** Steam games whose store page declares Ukrainian — the same list as on the [Officially in Ukrainian](https://games.emp-ua.com/en/ukrainian/) page. This is an export as of the `exported` date: games with at least `min_ukrainian_reviews` reviews in Ukrainian (0 — games with no such reviews as well), without software. The field names are Steam's where Steam has such fields.

| Field | Content |
| --- | --- |
| `steam_appid`, `name` | the App ID and the title on Steam |
| `name_ukrainian` | the Ukrainian title on Steam; no field when the store has none |
| `release_date` | the Steam release date (YYYY-MM-DD) |
| `developers`, `publishers` | developers and publishers as on Steam |
| `genres` | Steam genres |
| `ukrainian` | `audio` — voice-over and text, `text` — text only |
| `is_free` | whether the game is free |
| `ukrainian_reviews` | reviews in Ukrainian by all owners of the game; the language list on the Steam page counts only purchases made on Steam, so its number may be smaller |
| `collected` | the collection date (YYYY-MM-DD) |

- The list does not cover all such games: they were selected by the open [Steam Games Dataset](https://huggingface.co/datasets/FronkonGames/steam-games-dataset) by FronkonGames (CC BY 4.0), and the data on each of them were requested from Steam itself. The newest games and those that got Ukrainian recently may be missing.
- Ukrainian is declared on the game's page by its developer or publisher; the data do not show who made the translation or how good it is.
- The file holds no levels of ties to the aggressor state: they are on the site.
- The games are not selected by content, so adult games are among them.
- The data are given “as is”, their source is Steam. The GPL v3 license covers the code, not these data; the project is not affiliated with Valve.

---

## 🏗️ Архітектура / Architecture

**UA:**

```
emp-ua-games-check/
├── src/
│   ├── normalize.ts        # Нормалізація назв
│   ├── input.ts            # Спільний формат списку гравця
│   ├── paste.ts            # Розбір вставленого списку
│   ├── library.ts          # Розбір збереженої сторінки бібліотеки чи бажаного Steam
│   ├── gameIndex.ts        # Перевірка й читання індексу бази
│   ├── match.ts            # Зіставлення й категорії
│   ├── catalog.ts          # Службовий каталог: перевірка, читання й зіставлення (ширша перевірка)
│   ├── steamHandoff.ts     # Передача списку після входу через Steam (спільний формат Worker і сторінки)
│   ├── ui.ts               # Інтерфейс інструмента (mountCheck)
│   ├── strings.ts          # Рядки інтерфейсу двома мовами
│   └── index.ts            # Публічний інтерфейс пакета
├── worker/                 # Worker входу через Steam і лічильника (games.emp-ua.com/api/*)
│   ├── src/
│   │   ├── index.ts        # Адреси /api/steam/* і /api/checks
│   │   ├── openid.ts       # Вхід через Steam (OpenID 2.0) і перевірка відповіді
│   │   ├── steam.ts        # Список ігор через Steam Web API
│   │   ├── handoff.ts      # Проміжна сторінка після входу
│   │   └── state.ts        # Добова межа входів і лічильник перевірок (Durable Object)
│   └── wrangler.jsonc      # Налаштування Worker (без секретів)
├── data/
│   └── steam-ukrainian-games.json  # Відкритий перелік ігор Steam з офіційною українською
├── .github/workflows/      # Тести й реліз за тегом
├── test/                   # Тести й генератор синтетичного зразка
├── LOGIC.md                # Логіка й формати
├── CHANGELOG.md            # Історія версій
└── LICENSE                 # Ліцензія проєкту (GPL v3)
```

**EN:**

```
emp-ua-games-check/
├── src/
│   ├── normalize.ts        # Title normalisation
│   ├── input.ts            # Common format of the player's list
│   ├── paste.ts            # Pasted-list parsing
│   ├── library.ts          # Saved Steam library or wishlist page parsing
│   ├── gameIndex.ts        # Database index validation and reading
│   ├── match.ts            # Matching and categories
│   ├── catalog.ts          # The service catalogue: validation, reading and matching (the wider check)
│   ├── steamHandoff.ts     # The list handoff after a Steam sign-in (a format shared by the Worker and the page)
│   ├── ui.ts               # The tool interface (mountCheck)
│   ├── strings.ts          # Interface strings in two languages
│   └── index.ts            # The package's public interface
├── worker/                 # The Steam sign-in and counter Worker (games.emp-ua.com/api/*)
│   ├── src/
│   │   ├── index.ts        # The /api/steam/* and /api/checks addresses
│   │   ├── openid.ts       # Steam sign-in (OpenID 2.0) and answer verification
│   │   ├── steam.ts        # The game list through the Steam Web API
│   │   ├── handoff.ts      # The intermediate page after the sign-in
│   │   └── state.ts        # The daily sign-in cap and the checks counter (Durable Object)
│   └── wrangler.jsonc      # Worker settings (no secrets)
├── data/
│   └── steam-ukrainian-games.json  # The open list of Steam games with official Ukrainian
├── .github/workflows/      # Tests and the release by tag
├── test/                   # Tests and the synthetic sample generator
├── LOGIC.md                # Logic and formats
├── CHANGELOG.md            # Version history
└── LICENSE                 # Project license (GPL v3)
```

**UA:** Індекс бази (`/check-index.json`) і службовий каталог (`/check-catalog.json`) збирає сайт із тих самих даних і тією самою логікою, що й таблицю бази; сайт підключає цей репозиторій як залежність і викликає `mountCheck`, а вигляд інструмента задає сторінка сайту.

**EN:** The database index (`/check-index.json`) and the service catalogue (`/check-catalog.json`) are built by the site from the same data and with the same logic as the database table; the site uses this repository as a dependency and calls `mountCheck`, while the site page provides the tool's look.

```ts
import { mountCheck } from 'emp-ua-games-check/ui';

mountCheck(document.getElementById('check-tool')!, {
  lang: 'uk',
  indexUrl: '/check-index.json',
  tableUrl: '/',
  // Необов'язково: ширша перевірка / Optional: the wider check
  catalog: { url: '/check-catalog.json', count: 1120, unassessed: 300, updated: '2026-12-15' },
  // Необов'язково: вхід через Steam і лічильник / Optional: the Steam sign-in and the counter
  steam: { loginUrl: '/api/steam/login?lang=uk', buttonImage: '/steam-sign-in.png' },
  counter: { url: '/api/checks' },
});
```

---

## 🤖 Використання ШІ / AI usage

**UA:**

- **Код:** пишеться за допомогою ШІ-асистента (Claude: Opus) за моїм проєктуванням і тестуванням.
- **Дані:** базу ігор я збираю сам: першоджерела відкриваю й переношу вручну, а ШІ допомагає шукати, що варто перевірити, і формулювати примітки; перевірка джерел і остаточне рішення — мої. Докладніше — у розділі [«База ігор»](https://emp-ua.com/about/#games) на сторінці «Про створення та ШІ». Цей репозиторій дані бази лише читає.
- **Репозиторій:** код, логіка й відкритий перелік ігор з офіційною українською — без індексу бази й без даних гравців.

**EN:**

- **Code:** written with AI assistance (Claude: Opus) under my design and testing.
- **Data:** I collect the games database myself: I open and transfer the primary sources manually, while AI helps find what is worth checking and word the notes; checking the sources and the final decision are mine. More in the [Games database](https://emp-ua.com/en/about/#games) section of the How it's made and AI page. This repository only reads the database.
- **Repository:** code, logic and the open list of games with official Ukrainian — no database index and no player data.

---

## 💜 Підтримка / Support the Project

**UA:** Якщо цей проєкт виявився корисним — підтримати можна тут:

**EN:** If you find this project useful — support is appreciated:

- ☕ [Ko-fi](https://ko-fi.com/emp_ua)
- 🏦 [Monobank](https://send.monobank.ua/jar/7PnVgizntU)
- 💳 [StreamElements](https://streamelements.com/emp_ua/tip) — PayPal

---

## 📺 Автор / Author

**UA:** **EMP_UA** — Український контент-мейкер та локалізатор ігор.

**EN:** **EMP_UA** — Ukrainian content creator & game localizer.

[YouTube](https://www.youtube.com/@EMPs_UA) • [Twitch](https://www.twitch.tv/emp_ua) • [Discord](https://discord.gg/QdmgsCgPkp) • [Telegram](https://t.me/EMP_UA) • [Website](https://emp-ua.com)

---

## Принципи проєкту / Project Principles

**UA:**

1. Звірка — лише з базою сайту й службовим каталогом. Ігри поза ними не скануються й не оцінюються; ігри каталогу оцінюються лише за розробником і видавцем і показуються окремо; «зв'язків не виявлено» не показується, поки збір даних про гру триває.
2. Список гравця не залишає його браузер і ніде не зберігається.
3. Без нечіткого пошуку: краще «немає в базі», ніж хибний збіг.
4. У репозиторії немає даних бази й даних гравців — лише код, логіка в md і відкритий перелік ігор з офіційною українською.

**EN:**

1. Matching covers the site database and the service catalogue only. Other games are neither scanned nor assessed; catalogue games are assessed by developer and publisher only and shown separately; “no ties found” is never shown while data collection on a game continues.
2. The player's list never leaves their browser and is stored nowhere.
3. No fuzzy matching: “not in the database” is better than a false match.
4. The repository holds no database data and no player data — only code, logic in md and the open list of games with official Ukrainian.

## Правові застереження / Legal

**UA:** Цей репозиторій містить лише власний код і документацію. Steam і Valve — товарні знаки Valve Corporation; інструмент не пов'язаний з Valve і не схвалений нею, а Steam згадується лише як джерело списку ігор гравця. Код — під ліцензією GNU GPL v3 (див. [`LICENSE`](LICENSE)): змінену версію можна поширювати лише з відкритим кодом під тією самою ліцензією.

**EN:** This repository contains only original code and documentation. Steam and Valve are trademarks of Valve Corporation; the tool is neither affiliated with nor endorsed by Valve, and Steam is mentioned only as the source of the player's game list. The code is under the GNU GPL v3 (see [`LICENSE`](LICENSE)): a modified version may be distributed only with its source code open under the same license.
