/**
 * UA: Рядки інтерфейсу перевірки двома мовами: `uk` і `en`. Ключі однакові для обох мов; рядки з даними — функції.
 *     Назви категорій збігаються з підписами рівнів зв'язків у таблиці бази на games.emp-ua.com.
 *     Країна — «країна-агресор» / “the aggressor state”.
 * EN: The check interface strings in two languages: `uk` and `en`. The keys are the same for both; strings with data are
 *     functions. Category names match the links-level labels of the database table on games.emp-ua.com.
 *     The country is “країна-агресор” / “the aggressor state”.
 */
import type { LibraryError, LibrarySource } from './library.ts';
import type { Category } from './match.ts';

export type Lang = 'uk' | 'en';

const uk = {
  locale: 'uk-UA',
  indexLoading: 'Завантажую базу…',
  indexReady: (count: string, date: string) => `Ігор у базі: ${count} (оновлено ${date}). Ігри поза базою не оцінюються.`,
  indexFailed: 'Не вдалося завантажити базу. Оновіть сторінку трохи згодом.',
  pasteHeading: 'Вставити список',
  pasteHint: (limit: string) =>
    `По одній грі в рядку: Steam App ID, посилання на сторінку гри в Steam або назва. До ${limit} рядків.`,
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
  fileNote: (limitMb: string) => `Власні списки видно й за прихованого профілю. Розмір файлу — до ${limitMb} МБ.`,
  fileLabel: 'Файл сторінки (.html)',
  reading: 'Читаю файл…',
  checking: 'Перевіряю…',
  emptyInput: 'Список порожній: вставте хоча б одну гру.',
  tooManyLines: (lines: string, limit: string) => `У списку ${lines} рядків, а перевірити за раз можна до ${limit}. Розбийте список на частини.`,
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
};

const en: typeof uk = {
  locale: 'en-GB',
  indexLoading: 'Loading the database…',
  indexReady: (count: string, date: string) => `Games in the database: ${count} (updated ${date}). Games outside it are not assessed.`,
  indexFailed: 'Could not load the database. Please reload the page a little later.',
  pasteHeading: 'Paste a list',
  pasteHint: (limit: string) => `One game per line: a Steam App ID, a link to the game's Steam page, or a title. Up to ${limit} lines.`,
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
  fileNote: (limitMb: string) => `Your own lists are visible even with a private profile. File size — up to ${limitMb} MB.`,
  fileLabel: 'Page file (.html)',
  reading: 'Reading the file…',
  checking: 'Checking…',
  emptyInput: 'The list is empty: paste at least one game.',
  tooManyLines: (lines: string, limit: string) => `The list has ${lines} lines, and up to ${limit} can be checked at once. Split the list into parts.`,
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
};

export type CheckStrings = typeof uk;

/** UA: Рядки інтерфейсу мовою `lang`. / EN: The interface strings in the `lang` language. */
export function checkStrings(lang: Lang): CheckStrings {
  return lang === 'en' ? en : uk;
}
