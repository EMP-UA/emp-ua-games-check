/**
 * UA: Рядки інтерфейсу перевірки двома мовами: `uk` і `en`. Ключі однакові для обох мов; рядки з даними — функції.
 *     Назви категорій збігаються з підписами рівнів зв'язків у таблиці бази на games.emp-ua.com.
 *     Країна — «країна-агресор» / “the aggressor state”.
 * EN: The check interface strings in two languages: `uk` and `en`. The keys are the same for both; strings with data are
 *     functions. Category names match the links-level labels of the database table on games.emp-ua.com.
 *     The country is “країна-агресор” / “the aggressor state”.
 */
import type { LinksLevel } from './gameIndex.ts';
import type { LibraryError, LibrarySource } from './library.ts';
import type { CatalogCategory } from './catalog.ts';
import type { Category } from './match.ts';
import type { SteamHandoffError } from './steamHandoff.ts';

export type Lang = 'uk' | 'en';

const uk = {
  locale: 'uk-UA',
  indexLoading: 'Завантажую базу…',
  indexReady: (count: string, date: string) => `Ігор у базі: ${count} (оновлено ${date}). Ігри поза базою не оцінюються.`,
  indexReadyCatalog: (count: string, date: string, catalogCount: string, unassessed?: string) =>
    `Ігор у базі: ${count} (оновлено ${date}). Ще оцінено за відомими розробниками й видавцями: ${catalogCount}.${unassessed ? ` Мають у Steam офіційну українську, але ще не проаналізовані: ${unassessed} — у результаті вони стоять окремим блоком, з назвами, але без висновку про зв'язки.` : ''} Решта ігор поза базою не оцінюється.`,
  indexFailed: 'Не вдалося завантажити базу. Оновіть сторінку трохи згодом.',
  pasteHeading: 'Вставити список',
  pasteHint: (limit: string) =>
    `По одній грі в рядку: Steam App ID, посилання на сторінку гри в Steam або назва. App ID і посилання можна також писати в один рядок через кому чи пробіл. До ${limit} ігор.`,
  pasteLabel: 'Список ігор',
  pastePlaceholder: '292030\nhttps://store.steampowered.com/app/292030/\nНазва гри',
  check: 'Перевірити список',
  clear: 'Очистити',
  fileHeading: 'Файл зі Steam: бібліотека чи список бажаного',
  fileSteps: [
    'Увійдіть у Steam у браузері й відкрийте свою бібліотеку (steamcommunity.com/my/games/?tab=all) або свій список бажаного (кнопка «Список бажаного» в крамниці Steam).',
    'Збережіть сторінку (Ctrl+S) з типом «Веб-сторінка, лише HTML».',
    'Виберіть збережений файл нижче — перевірка почнеться одразу.',
  ],
  fileNote: (limitMb: string) =>
    `Увійшовши у свій акаунт Steam, ви бачите власні списки й за прихованого профілю (без входу прихований профіль їх не показує). Розмір файлу — до ${limitMb} МБ.`,
  fileLabel: 'Файл сторінки (.html)',
  steamHeading: 'Вхід через Steam: бібліотека',
  steamNote:
    'Steam підтверджує лише номер вашого профілю (SteamID): пароль вводиться на сайті Steam, а не тут. Список ігор сайт отримує від Steam і одразу передає цій сторінці; ні SteamID, ні список не зберігаються.',
  steamLimitsHeading: 'Steam віддає не всі ігри:',
  steamLimits: [
    'лише коли в налаштуваннях приватності профілю відкрито «Подробиці ігор»;',
    'без ігор, позначених як приватні;',
    'без безкоштовних ігор, у які ви не грали;',
    'без списку бажаного.',
  ],
  steamFull: 'Усі ігри дає файл зі Steam: збережіть сторінку бібліотеки чи списку бажаного, увійшовши у свій акаунт Steam у браузері.',
  steamButton: 'Увійти через Steam',
  checksDone: (n: string) => `Перевірок виконано: ${n}`,
  steamSource: 'Вхід через Steam: бібліотека акаунта.',
  steamErrors: {
    cancelled: 'Вхід через Steam скасовано.',
    'not-verified': 'Steam не підтвердив вхід. Спробуйте ще раз.',
    private:
      'Steam не віддав список ігор: у профілі приховано «Подробиці ігор». Відкрийте їх у налаштуваннях приватності профілю Steam або скористайтеся файлом бібліотеки — він працює й за прихованого профілю.',
    empty: 'Бібліотека акаунта Steam порожня.',
    limit: 'Вхід через Steam на сьогодні тимчасово недоступний. Скористайтеся файлом бібліотеки чи вставкою списку.',
    unavailable: 'Steam зараз недоступний. Спробуйте трохи згодом або скористайтеся файлом бібліотеки чи вставкою списку.',
  } satisfies Record<SteamHandoffError, string>,
  reading: 'Читаю файл…',
  checking: 'Перевіряю…',
  emptyInput: 'Список порожній: вставте хоча б одну гру.',
  tooManyLines: (lines: string, limit: string) => `У списку ${lines} ігор, а перевірити за раз можна до ${limit}. Розбийте список на частини.`,
  fileTooLarge: (limitMb: string) => `Файл більший за ${limitMb} МБ: це не схоже на збережену сторінку бібліотеки.`,
  fileReadFailed: 'Не вдалося прочитати файл.',
  libraryErrors: {
    'no-page-data':
      'У файлі немає даних бібліотеки. Збережіть сторінку саме як «Веб-сторінка, лише HTML»: у режимі «повністю» браузер зберігає вже перебудовану сторінку без цих даних.',
    'bad-page-data': 'Дані бібліотеки у файлі пошкоджені. Збережіть сторінку ще раз.',
    'no-game-list':
      'У файлі не знайдено ні бібліотеки, ні списку бажаного: можливо, це інша сторінка або Steam змінив її формат. Скористайтеся вставкою списку.',
    'empty-game-list': 'Список ігор у файлі порожній.',
  } satisfies Record<LibraryError, string>,
  sources: {
    library: 'Файл: бібліотека Steam — сторінка містить назви й App ID усіх ігор.',
    wishlist:
      'Файл: список бажаного Steam. Ця сторінка, на відміну від бібліотеки, містить App ID усіх ігор, а назви — лише перших показаних: решту назв Steam довантажує під час гортання, тож у збереженому файлі їх немає. Звірка йде за App ID, тож на результат це не впливає: знайдені ігри показано з назвами з бази, а ігри, яких немає в базі, — здебільшого лише за App ID.',
  } satisfies Record<LibrarySource, string>,
  resultHeading: 'Результат',
  summary: (checked: string, found: string, notFound: string) =>
    `Ігор у списку: ${checked}. Знайдено в базі: ${found}. Немає в базі: ${notFound}.`,
  skipped: (n: string) => `Пропущено рядків, що не схожі на гру: ${n}.`,
  duplicates: (n: string) => `Повтори, враховані один раз: ${n}.`,
  categories: {
    direct: 'Підтверджені зв\'язки',
    probable: 'Ймовірні зв\'язки',
    pending: 'Збір даних триває',
    none: 'Зв\'язків не виявлено',
  } satisfies Record<Category, string>,
  categoryNotes: {
    direct: 'Гра, її розробник чи видавець мають підтверджені зв\'язки з країною-агресором.',
    probable: 'Дані про зв\'язки гри, її розробника чи видавця з країною-агресором є, але не підтверджені повністю.',
    pending: 'Оцінку ще не завершено: дані про гру чи її компанії ще збираються.',
    none: 'За зібраними даними зв\'язків гри, її розробника й видавця з країною-агресором не виявлено.',
  } satisfies Record<Category, string>,
  tagByTitle: 'за назвою',
  tagByTitleTitle: 'Знайдено за назвою, а не за App ID: перевірте, чи це та сама гра.',
  tagPending: 'збір даних триває',
  tagPendingTitle: 'Дані про гру ще збираються; виявлені зв\'язки від цього не зникають.',
  developer: 'Розробник',
  publisher: 'Видавець',
  openCard: 'Відкрити картку гри в таблиці бази (нова вкладка)',
  notFoundHeading: (n: string) => `Немає в базі: ${n}`,
  notFoundNote: 'Цих ігор немає в базі сайту, тож вони не оцінюються.',
  noMatches: 'Жодної гри зі списку немає в базі.',
  catalogLoading: 'Виконую ширшу перевірку…',
  catalogFailed: 'Ширшу перевірку за розробником і видавцем зараз виконати не вдалося. Результат за базою — нижче.',
  catalogSummary: (n: string) => `З ігор поза базою оцінено за розробником і видавцем: ${n}.`,
  catalogNewSummary: (n: string) => `Ще мають офіційну українську, але їх не проаналізовано: ${n}.`,
  catalogHeading: 'Ширша перевірка: ігри поза базою — за розробником і видавцем',
  catalogNote: (count: string, date: string, unassessed?: string) =>
    `Крім бази на сайті, EMP_UA веде службовий список ігор, розробник чи видавець яких уже є в базі компаній (${count} ігор станом на ${date}). Самі ці ігри не досліджувались, тож оцінку тут дано лише за розробником і видавцем — за даними бази про ці компанії.${unassessed ? ` У списку є й ігри з офіційною українською, яких ще не проаналізовано (${unassessed}).` : ''}`,
  catalogBlock: (category: string, n: string) => `${category}: ${n}`,
  catalogCategories: {
    direct: 'Підтверджені зв\'язки за розробником і видавцем',
    probable: 'Ймовірні зв\'язки за розробником і видавцем',
    pending: 'Досліджено не всі компанії гри',
    none: 'Зв\'язків не виявлено за розробником і видавцем',
    new: 'Є офіційна українська, гру не проаналізовано',
  } satisfies Record<CatalogCategory, string>,
  catalogCategoryNotes: {
    direct: 'Розробник чи видавець гри має підтверджені зв\'язки з країною-агресором.',
    probable: 'Дані про зв\'язки розробника чи видавця гри з країною-агресором є, але не підтверджені повністю.',
    pending: 'У досліджених компаній гри зв\'язків з країною-агресором не виявлено, але решту її розробників чи видавців ще не досліджено або не вказано в Steam (це видно в рядку гри), тож висновку про гру немає.',
    none: 'За зібраними даними зв\'язків розробника й видавця гри з країною-агресором не виявлено; саму гру не досліджено.',
    new: 'У Steam для цих ігор заявлено офіційну українську. Жодної їхньої компанії ще не досліджено, тож висновку про зв\'язки з країною-агресором немає.',
  } satisfies Record<CatalogCategory, string>,
  companyLinks: {
    direct: 'підтверджені зв\'язки',
    probable: 'ймовірні зв\'язки',
    none: 'зв\'язків не виявлено',
  } satisfies Record<LinksLevel, string>,
  companyNotResearched: 'не досліджено',
  companyNotListed: 'не вказано в Steam',
  catalogOwnerRaised: (company: string) =>
    `Підтверджені зв'язки: гра вийшла вже після переходу ${company} під власника з підтвердженими зв'язками (так само, як у базі ігор).`,
  openCompany: 'Відкрити ігри цієї компанії в таблиці бази (нова вкладка)',
  openCompanyGroup: 'Відкрити в таблиці бази ігри цієї компанії та її дочірніх компаній (нова вкладка)',
  notFoundWiderHeading: (n: string) => `Немає ні в базі, ні в службовому списку: ${n}`,
  notFoundWiderNote: 'Ці ігри не оцінюються.',
};

const en: typeof uk = {
  locale: 'en-GB',
  indexLoading: 'Loading the database…',
  indexReady: (count: string, date: string) => `Games in the database: ${count} (updated ${date}). Games outside it are not assessed.`,
  indexReadyCatalog: (count: string, date: string, catalogCount: string, unassessed?: string) =>
    `Games in the database: ${count} (updated ${date}). Also assessed by known developers and publishers: ${catalogCount}.${unassessed ? ` With official Ukrainian on Steam but not analysed yet: ${unassessed} — in the result they form a separate block, shown by title but with no conclusion about ties.` : ''} Other games outside the database are not assessed.`,
  indexFailed: 'Could not load the database. Please reload the page a little later.',
  pasteHeading: 'Paste a list',
  pasteHint: (limit: string) =>
    `One game per line: a Steam App ID, a link to the game's Steam page, or a title. App IDs and links may also share a line, separated by commas or spaces. Up to ${limit} games.`,
  pasteLabel: 'Game list',
  pastePlaceholder: '292030\nhttps://store.steampowered.com/app/292030/\nGame title',
  check: 'Check the list',
  clear: 'Clear',
  fileHeading: 'A file from Steam: library or wishlist',
  fileSteps: [
    'Sign in to Steam in your browser and open your library (steamcommunity.com/my/games/?tab=all) or your wishlist (the “Wishlist” button in the Steam store).',
    'Save the page (Ctrl+S) as “Webpage, HTML only”.',
    'Choose the saved file below — the check starts right away.',
  ],
  fileNote: (limitMb: string) =>
    `Signed in to your Steam account, you see your own lists even with a private profile (without signing in, a private profile does not show them). File size — up to ${limitMb} MB.`,
  fileLabel: 'Page file (.html)',
  steamHeading: 'Sign in through Steam: library',
  steamNote:
    'Steam confirms only your profile number (SteamID): the password is entered on Steam’s site, not here. The site gets the game list from Steam and passes it straight to this page; neither the SteamID nor the list is stored.',
  steamLimitsHeading: 'Steam does not return every game:',
  steamLimits: [
    'only when “Game details” are public in the profile’s privacy settings;',
    'without games marked as private;',
    'without free games you have not played;',
    'without the wishlist.',
  ],
  steamFull: 'All games come from the file from Steam: save the library or wishlist page while signed in to your Steam account in the browser.',
  steamButton: 'Sign in through Steam',
  checksDone: (n: string) => `Checks performed: ${n}`,
  steamSource: 'Sign-in through Steam: the account library.',
  steamErrors: {
    cancelled: 'The Steam sign-in was cancelled.',
    'not-verified': 'Steam did not confirm the sign-in. Please try again.',
    private:
      'Steam did not return the game list: “Game details” are private in the profile. Make them public in the Steam profile privacy settings, or use the library file — it works with a private profile too.',
    empty: 'The Steam account library is empty.',
    limit: 'Sign-in through Steam is temporarily unavailable for today. Please use the library file or paste a list.',
    unavailable: 'Steam is unavailable right now. Please try a little later, or use the library file or paste a list.',
  },
  reading: 'Reading the file…',
  checking: 'Checking…',
  emptyInput: 'The list is empty: paste at least one game.',
  tooManyLines: (lines: string, limit: string) => `The list has ${lines} games, and up to ${limit} can be checked at once. Split the list into parts.`,
  fileTooLarge: (limitMb: string) => `The file is larger than ${limitMb} MB: this does not look like a saved library page.`,
  fileReadFailed: 'Could not read the file.',
  libraryErrors: {
    'no-page-data':
      'The file holds no library data. Save the page as “Webpage, HTML only”: in the “Complete” mode the browser saves the already rebuilt page without this data.',
    'bad-page-data': 'The library data in the file are damaged. Save the page again.',
    'no-game-list':
      'Neither a library nor a wishlist was found in the file: it may be another page, or Steam may have changed its format. Please use the paste option.',
    'empty-game-list': 'The game list in the file is empty.',
  },
  sources: {
    library: 'File: Steam library — the page holds the titles and App IDs of all games.',
    wishlist:
      'File: Steam wishlist. Unlike the library, this page holds the App IDs of all games but the titles of only the first ones shown: Steam loads the other titles while you scroll, so the saved file does not have them. Matching goes by App ID, so the result is not affected: games found are shown with their titles from the database, while games that are not in the database are mostly shown by App ID only.',
  },
  resultHeading: 'Result',
  summary: (checked: string, found: string, notFound: string) =>
    `Games in the list: ${checked}. Found in the database: ${found}. Not in the database: ${notFound}.`,
  skipped: (n: string) => `Lines skipped as not a game: ${n}.`,
  duplicates: (n: string) => `Repeats counted once: ${n}.`,
  categories: {
    direct: 'Confirmed ties',
    probable: 'Probable ties',
    pending: 'Data collection in progress',
    none: 'No ties found',
  },
  categoryNotes: {
    direct: 'The game, its developer or its publisher has confirmed ties to the aggressor state.',
    probable: 'There are data on ties of the game, its developer or its publisher to the aggressor state, but they are not fully confirmed.',
    pending: 'The assessment is not finished yet: data on the game or its companies are still being collected.',
    none: 'According to the data collected, no ties of the game, its developer and its publisher to the aggressor state were found.',
  },
  tagByTitle: 'by title',
  tagByTitleTitle: 'Found by title, not by App ID: please check that it is the same game.',
  tagPending: 'data collection in progress',
  tagPendingTitle: 'Data on the game are still being collected; ties already found do not disappear because of that.',
  developer: 'Developer',
  publisher: 'Publisher',
  openCard: "Open the game's card in the database table (new tab)",
  notFoundHeading: (n: string) => `Not in the database: ${n}`,
  notFoundNote: 'These games are not in the site database, so they are not assessed.',
  noMatches: 'None of the games in the list is in the database.',
  catalogLoading: 'Running the wider check…',
  catalogFailed: 'The wider check by developer and publisher could not be run right now. The result against the database is below.',
  catalogSummary: (n: string) => `Of the games outside the database, assessed by developer and publisher: ${n}.`,
  catalogNewSummary: (n: string) => `Also with official Ukrainian, but not analysed: ${n}.`,
  catalogHeading: 'Wider check: games outside the database — by developer and publisher',
  catalogNote: (count: string, date: string, unassessed?: string) =>
    `Besides the database on the site, EMP_UA keeps a service list of games whose developer or publisher is already in the companies database (${count} games as of ${date}). These games themselves were not researched, so the assessment here comes from the developer and publisher only — from the database data on these companies.${unassessed ? ` The list also holds games with official Ukrainian that have not been analysed yet (${unassessed}).` : ''}`,
  catalogBlock: (category: string, n: string) => `${category}: ${n}`,
  catalogCategories: {
    direct: 'Confirmed ties by developer and publisher',
    probable: 'Probable ties by developer and publisher',
    pending: 'Not all of the game\'s companies are researched',
    none: 'No ties found by developer and publisher',
    new: 'Official Ukrainian available, the game is not analysed',
  },
  catalogCategoryNotes: {
    direct: "The game's developer or publisher has confirmed ties to the aggressor state.",
    probable: "There are data on ties of the game's developer or publisher to the aggressor state, but they are not fully confirmed.",
    pending: "No ties to the aggressor state were found for the game's researched companies, but its other developers or publishers have not been researched yet or are not listed on Steam (the game's row shows this), so there is no conclusion about the game.",
    none: "According to the data collected, no ties of the game's developer and publisher to the aggressor state were found; the game itself was not researched.",
    new: 'Official Ukrainian is declared for these games on Steam. None of their companies has been researched yet, so there is no conclusion about ties to the aggressor state.',
  },
  companyLinks: {
    direct: 'confirmed ties',
    probable: 'probable ties',
    none: 'no ties found',
  },
  companyNotResearched: 'not researched',
  companyNotListed: 'not listed on Steam',
  catalogOwnerRaised: (company: string) =>
    `Confirmed ties: the game came out after ${company} came under an owner with confirmed ties (the same as in the games database).`,
  openCompany: "Open this company's games in the database table (new tab)",
  openCompanyGroup: "Open the games of this company and its subsidiaries in the database table (new tab)",
  notFoundWiderHeading: (n: string) => `In neither the database nor the service list: ${n}`,
  notFoundWiderNote: 'These games are not assessed.',
};

export type CheckStrings = typeof uk;

/** UA: Рядки інтерфейсу мовою `lang`. / EN: The interface strings in the `lang` language. */
export function checkStrings(lang: Lang): CheckStrings {
  return lang === 'en' ? en : uk;
}
