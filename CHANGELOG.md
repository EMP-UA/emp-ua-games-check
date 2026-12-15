# Changelog

Формат базується на [Keep a Changelog](https://keepachangelog.com/uk/1.1.0/).
Based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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
