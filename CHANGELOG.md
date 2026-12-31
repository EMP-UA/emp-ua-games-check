# Changelog

Формат базується на [Keep a Changelog](https://keepachangelog.com/uk/1.1.0/).
Based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.6.0] - 2026-12-31

### UA: Додано
- Ширша перевірка: гра знаходиться й за українською назвою зі Steam; обидві назви показано в рядку, перша — мовою сторінки. У каталозі це необов'язкове поле `n`
- `data/steam-ukrainian-games.json`: поле `name_ukrainian` — українська назва в Steam, її мають 413 із 11 102 ігор; решта полів без змін

### EN: Added
- Wider check: a game is also found by its Ukrainian title from Steam; the row shows both titles, the one in the page language first. In the catalogue this is the optional `n` field
- `data/steam-ukrainian-games.json`: the `name_ukrainian` field — the Ukrainian title on Steam, which 413 of the 11,102 games have; the other fields are unchanged

## [1.5.1] - 2026-12-30

### UA: Змінено
- `data/steam-ukrainian-games.json` — 11 102 гри Steam з офіційною українською замість 1600: також ігри, які мають 1–4 рецензії українською або не мають жодної (`min_ukrainian_reviews` — 0); склад полів той самий
- Рядок над формою називає й кількість ігор з офіційною українською, яких ще не проаналізовано, і пояснює, що в результаті вони стоять окремим блоком із назвами

### EN: Changed
- `data/steam-ukrainian-games.json` — 11,102 Steam games with official Ukrainian instead of 1,600: games with 1–4 Ukrainian reviews or none at all are included as well (`min_ukrainian_reviews` is 0); the fields are the same
- The line above the form also gives the number of games with official Ukrainian that have not been analysed yet and explains that the result shows them by title in a separate block

## [1.5.0] - 2026-12-30

### UA: Додано
- Ширша перевірка: категорія «Є офіційна українська, гру не проаналізовано» — ігри з офіційною українською локалізацією, жодної компанії яких ще не досліджено; рядок показує назву гри й компаній без висновку про зв'язки
- `mountCheck`: параметр `catalog.unassessed` — кількість таких ігор у каталозі
- `data/steam-ukrainian-games.json` — відкритий перелік 1600 ігор Steam з офіційною українською (вивантаження 30.12.2026); опис полів — у README

### UA: Змінено
- Формат каталогу (версія 2): поле `l` гри необов'язкове; версії до 1.5.0 такі записи пропускають
- `CatalogMatch.category` і `CatalogMatchResult.counts` мають тип `CatalogCategory` (категорії бази й `new`)

### EN: Added
- The wider check: the “Official Ukrainian available, the game is not analysed” category — games with an official Ukrainian localization none of whose companies has been researched yet; the row shows the titles of the game and its companies with no conclusion about ties
- `mountCheck`: the `catalog.unassessed` option — the number of such games in the catalogue
- `data/steam-ukrainian-games.json` — the open list of 1,600 Steam games with official Ukrainian (exported on 30.12.2026); the fields are described in the README

### EN: Changed
- The catalogue format (version 2): a game's `l` field is optional; versions before 1.5.0 skip such entries
- `CatalogMatch.category` and `CatalogMatchResult.counts` use the `CatalogCategory` type (the database categories and `new`)

## [1.4.0] - 2026-12-29

### UA: Додано
- Ширша перевірка: категорія «Досліджено не всі компанії гри» — у досліджених компаній зв'язків не виявлено, але хоч одного розробника чи видавця не досліджено або не вказано в Steam
- Ширша перевірка: коли розробника чи видавця немає в даних Steam, рядок гри показує «не вказано в Steam»

### UA: Змінено
- Ширша перевірка: «Зв'язків не виявлено» — лише для ігор, розробника й видавця яких вказано й усіх досліджено; формат каталогу той самий (версія 2)
- `CatalogMatch` має поле `category`, а `CatalogMatchResult.counts` рахує ігри за категоріями (`catalogCategoryOf`)

### EN: Added
- The wider check: the “Not all of the game's companies are researched” category — no ties found for the researched companies, but at least one developer or publisher has not been researched or is not listed on Steam
- The wider check: when the Steam data hold no developer or publisher, the game's row shows “not listed on Steam”

### EN: Changed
- The wider check: “No ties found” is only for games whose developer and publisher are listed and all researched; the catalogue format is the same (version 2)
- `CatalogMatch` has a `category` field, and `CatalogMatchResult.counts` counts games by category (`catalogCategoryOf`)

## [1.3.0] - 2026-12-17

### UA: Додано
- Ширша перевірка: фільтр компанії `co=` — посилання на ігри таблиці бази, де компанію названо лише через її дочірні компанії (наприклад, власник студії)
- Ширша перевірка: гра, що вийшла вже після переходу компанії під власника з підтвердженими зв'язками, позначена в каталозі (`o`), і рядок результату пояснює її рівень

### UA: Змінено
- Формат службового каталогу — версія 2 (поле `f` може мати вигляд `co=<запис компанії>`); каталог версії 1 не приймається
- Опис логіки й форматів — у `LOGIC.md` (замість `PLAN.md`): як інструмент працює зараз — способи передати список, розбір файлу зі Steam, формати індексу, каталогу й передачі після входу, вхід через Steam, лічильник, безпека

### EN: Added
- The wider check: the `co=` company filter — a link to the database-table games where the company appears only through its subsidiaries (for example, a studio's owner)
- The wider check: a game released after its company came under an owner with confirmed ties is marked in the catalogue (`o`), and the result row explains its level

### EN: Changed
- The service catalogue format is version 2 (the `f` field may read `co=<company record>`); a version 1 catalogue is not accepted
- The logic and formats description lives in `LOGIC.md` (replacing `PLAN.md`): how the tool works now — the ways to provide a list, Steam file parsing, the index, catalogue and handoff formats, the Steam sign-in, the counter, security

## [1.2.2] - 2026-12-16

### UA: Виправлено
- Лічильник перевірок: браузер більше не кешує число (`no-store` у відповіді Worker і в запиті сторінки), тож усі відвідувачі бачать одне спільне значення; на краю Cloudflare число кешується до 5 хвилин
- Дата «оновлено» в рядку про базу — дата даних (найпізніша перевірка позицій ігор і компаній), а не дата збірки сайту; опис поля `built` у PLAN
- Розбір файлу зі Steam: елемент із даними сторінки шукається за ідентифікатором у вікні довкола нього, тож час розбору лінійний за будь-якого вмісту файлу (спеціально зібраний файл із тисячами незакритих тегів більше не «завішує» вкладку); тест на такий файл

### EN: Fixed
- The checks counter: the browser no longer caches the number (`no-store` in the Worker's answer and in the page's request), so all visitors see one shared value; the number is cached at the Cloudflare edge for up to 5 minutes
- The “updated” date in the database line is the data date (the latest stance check of games and companies), not the site build date; the `built` field described in PLAN
- Steam file parsing: the page-data element is found by its id within a window around it, so parsing time is linear whatever the file content (a crafted file with thousands of unclosed tags no longer freezes the tab); a test for such a file

## [1.2.1] - 2026-12-15

### UA: Змінено
- Панель входу через Steam: обмеження списку, який віддає Steam (відкриті «Подробиці ігор», без приватних ігор, без безкоштовних ігор без запуску, без списку бажаного), винесено в окремий виділений блок (`egc-note`) зі списком пунктів і рядком про файл, що дає всі ігри

### EN: Changed
- The Steam sign-in panel: the limits of the list Steam returns (public “Game details”, no private games, no unplayed free games, no wishlist) are moved into a separate highlighted block (`egc-note`) with a bullet list and a line about the file that gives all games

## [1.2.0] - 2026-12-15

### UA: Додано
- Вхід через Steam: бібліотека акаунта без збереження файлу. Steam підтверджує лише SteamID (OpenID 2.0, пароль вводиться на сайті Steam); Worker `worker/` на маршруті `games.emp-ua.com/api/*` перевіряє відповідь (`check_authentication`, сервер входу, адреса повернення, вигляд SteamID, підписані поля, вік відповіді) і одним викликом `IPlayerService/GetOwnedGames` отримує App ID і назви ігор (список такий, яким його бачать інші: без ігор, позначених як приватні, і з безкоштовних — лише ті, у які гравець грав; ігри з обмеженим профілем у крамниці — теж)
- Передача списку на сторінку перевірки через `sessionStorage` вкладки (`steamHandoff.ts`): Worker нічого не зберігає й не ставить cookies, а сторінка відразу видаляє запис після читання
- Окремі повідомлення для прихованих «Подробиць ігор», порожньої бібліотеки, скасованого чи непідтвердженого входу, недоступного Steam і вичерпаної добової межі — з порадою скористатися файлом чи вставкою
- Захист ключа Steam Web API: виклик лише після входу, підтвердженого Steam; добова межа на весь сайт — 20 000 викликів (Durable Object `SiteState`)
- Лічильник перевірок: рядок «Перевірок виконано: N»; після кожної перевірки сторінка надсилає на `/api/checks` лише порожню позначку, без списку, App ID чи SteamID
- Параметри `steam` (адреса входу й офіційне зображення кнопки) і `counter` у `mountCheck`
- Робочий процес GitHub Actions: тести на кожен пуш і реліз за тегом із розділом версії з CHANGELOG.md
- Тести входу через Steam (підроблені й застарілі відповіді, скасування, недоступний Steam), розбору `GetOwnedGames`, проміжної сторінки й формату передачі

### EN: Added
- Sign-in through Steam: the account library without saving a file. Steam confirms only the SteamID (OpenID 2.0, the password is entered on Steam's site); the `worker/` Worker on the `games.emp-ua.com/api/*` route verifies the answer (`check_authentication`, the sign-in server, the return address, the SteamID form, the signed fields, the answer's age) and gets the App IDs and game titles with one `IPlayerService/GetOwnedGames` call (the list as others see it: without games marked as private, and of the free games only those the player has played; games with a limited store profile included)
- The list handoff to the check page through the tab's `sessionStorage` (`steamHandoff.ts`): the Worker stores nothing and sets no cookies, and the page deletes the entry right after reading it
- Dedicated messages for private “Game details”, an empty library, a cancelled or unconfirmed sign-in, an unavailable Steam and a reached daily cap — each suggesting the file or paste option
- Steam Web API key protection: a call only after a sign-in confirmed by Steam; a site-wide daily cap of 20,000 calls (the `SiteState` Durable Object)
- The checks counter: a “Checks performed: N” line; after every check the page sends to `/api/checks` only an empty mark, with no list, App IDs or SteamID
- The `steam` (sign-in address and official button image) and `counter` options of `mountCheck`
- A GitHub Actions workflow: tests on every push and a release by tag with the version's section of CHANGELOG.md
- Tests for the Steam sign-in (forged and stale answers, cancellation, an unavailable Steam), `GetOwnedGames` parsing, the intermediate page and the handoff format

## [1.1.0] - 2026-12-15

### UA: Додано
- Ширша перевірка за розробником і видавцем: ігри, яких немає в базі, звіряються зі службовим каталогом сайту (`/check-catalog.json`) — іграми, розробник чи видавець яких уже має позицію в базі компаній; окремий розділ результату за рівнями, біля кожної компанії — її рівень або «не досліджено», компанія з таблиці бази — посилання на таблицю з фільтром за нею
- Перевірка й читання каталогу (`readCatalog`) і зіставлення з ним (`createCatalogMatcher`): за App ID, а для вставлених назв — за назвою; невідома версія формату відхиляється, неправильні записи відкидаються
- Параметр `catalog` у `mountCheck` (адреса, кількість ігор і дата каталогу): рядок над формою показує кількість ігор каталогу, а сам каталог завантажується лише тоді, коли у списку є ігри поза базою
- Вставка: App ID і посилання можна писати в один рядок через кому, крапку з комою чи пробіл; рядок із назвою не ділиться (назви самі містять коми й пробіли); ліміт — 20 000 ігор
- README і PLAN: як самому переконатися, що список не покидає браузер (вкладки «Мережа» й «Джерела» в інструментах розробника, політика `connect-src 'self'`)
- Тести каталогу й розбору рядка зі списком App ID на синтетичному зразку

### EN: Added
- The wider check by developer and publisher: games that are not in the database are matched against the site's service catalogue (`/check-catalog.json`) — games whose developer or publisher already has a stance in the companies database; a separate result section by level, every company with its own level or “not researched”, a company from the database table linking to the table filtered by it
- Catalogue validation and reading (`readCatalog`) and matching against it (`createCatalogMatcher`): by App ID, and for pasted titles by title; an unknown format version is refused, malformed entries are rejected
- The `catalog` option of `mountCheck` (the catalogue address, game count and date): the line above the form shows the catalogue game count, while the catalogue itself is loaded only when the list holds games outside the database
- Paste: App IDs and links may share a line, separated by commas, semicolons or spaces; a line with a title is never split (titles contain commas and spaces themselves); the limit is 20,000 games
- README and PLAN: how to verify for yourself that the list never leaves the browser (the “Network” and “Sources” tabs of the developer tools, the `connect-src 'self'` policy)
- Tests for the catalogue and for splitting a line listing App IDs, on a synthetic sample

## [1.0.0] - 2026-12-15

### UA: Додано
- Розбір вставленого списку (`parsePaste`): Steam App ID, посилання з `/app/<id>`, назви; до 20 000 рядків, повтори зводяться в один запис, рядки, що не можуть бути грою, рахуються окремо
- Розбір збереженої сторінки бібліотеки чи списку бажаного Steam (`parseLibraryHtml`): лише App ID і назви з запитів `OwnedGames` чи `WishlistSortedFiltered`; окремі помилки для файлу без даних, пошкоджених даних, іншої сторінки чи зміненого формату й порожнього списку
- Нормалізація назв (`normalizeTitle`): регістр, ™®©, апострофи всіх видів, пунктуація, невидимі й повноширинні символи
- Перевірка й читання індексу бази (`readIndex`): невідома версія формату відхиляється, неправильні записи відкидаються
- Зіставлення (`createMatcher`): спершу за App ID, далі за назвою; гра з App ID поза базою зіставляється за назвою лише з іграми бази без App ID; без нечіткого пошуку
- Категорії результату: підтверджені зв'язки, ймовірні зв'язки, збір даних триває, зв'язків не виявлено, немає в базі
- Інтерфейс інструмента (`mountCheck`) українською й англійською: вставка, вибір файлу, результат зі згортанням блоків; увесь текст виводиться через `textContent`, нічого не зберігається
- Тести на синтетичному зразку (`npm test`, вбудований `node --test`, без залежностей)

### EN: Added
- Pasted-list parsing (`parsePaste`): Steam App IDs, links containing `/app/<id>`, titles; up to 20,000 lines, repeats collapse into one entry, lines that cannot be a game are counted separately
- Saved Steam library or wishlist page parsing (`parseLibraryHtml`): only App IDs and titles from the `OwnedGames` or `WishlistSortedFiltered` queries; dedicated errors for a file without data, damaged data, another page or a changed format, and an empty list
- Title normalisation (`normalizeTitle`): case, ™®©, apostrophes of every kind, punctuation, invisible and full-width characters
- Database index validation and reading (`readIndex`): an unknown format version is refused, malformed entries are rejected
- Matching (`createMatcher`): App ID first, then title; a game with an App ID outside the database is matched by title only to database games without an App ID; no fuzzy matching
- Result categories: confirmed ties, probable ties, data collection in progress, no ties found, not in the database
- The tool interface (`mountCheck`) in Ukrainian and English: paste, file picker, result with collapsible blocks; all text rendered through `textContent`, nothing stored
- Tests on a synthetic sample (`npm test`, built-in `node --test`, no dependencies)
