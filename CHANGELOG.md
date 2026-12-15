# Changelog

Формат базується на [Keep a Changelog](https://keepachangelog.com/uk/1.1.0/). Це перший публічний реліз.
Based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). This is the first public release.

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
