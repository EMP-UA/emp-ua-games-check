/**
 * UA: Розбір збереженої сторінки Steam (збережена як «Веб-сторінка, лише HTML»): власної бібліотеки
 *     (`steamcommunity.com/my/games/?tab=all`) або списку бажаного в крамниці Steam. Обидві сторінки вбудовують свої дані
 *     в елемент `<script type="application/json" id="valve-ssr-data">`; його поле `renderContext.queryData` — JSON-рядок
 *     зі станом запитів сторінки (`queries`).
 *     - Бібліотека — запит, у якого `queryKey[0] === "OwnedGames"`; `state.data` — масив записів з `appid` і `name`.
 *     - Список бажаного — запит `WishlistSortedFiltered`; `state.data.items` — масив записів з `appid` (без назв).
 *       Назви є лише в запитах `StoreItem` (`default_info`) для перших показаних ігор; вони додаються, коли є.
 *     З записів беруться лише App ID і назви; решта даних сторінки не читається.
 *     Під час завантаження сторінки скрипт Steam видаляє цей елемент із DOM, тому файл, збережений як «Веб-сторінка
 *     повністю» (знімок DOM), даних не містить — для такого файлу повертається помилка `no-page-data`.
 *     Формат внутрішній для Steam і може змінитися; кожна невідповідність повертає окрему помилку, а не порожній список.
 * EN: Parsing a saved Steam page (saved as “Webpage, HTML only”): the account's own library
 *     (`steamcommunity.com/my/games/?tab=all`) or the wishlist in the Steam store. Both pages embed their data in the
 *     `<script type="application/json" id="valve-ssr-data">` element; its `renderContext.queryData` field is a JSON
 *     string with the state of the page's queries (`queries`).
 *     - The library is the query whose `queryKey[0] === "OwnedGames"`; `state.data` is an array of records with `appid`
 *       and `name`.
 *     - The wishlist is the `WishlistSortedFiltered` query; `state.data.items` is an array of records with `appid`
 *       (no titles). Titles exist only in the `StoreItem` (`default_info`) queries for the first games shown; they are
 *       added when present.
 *     Only App IDs and titles are taken from the records; the rest of the page data is never read.
 *     While the page loads, Steam's script removes this element from the DOM, so a file saved as “Webpage, Complete”
 *     (a DOM snapshot) holds no data — such a file yields the `no-page-data` error.
 *     The format is internal to Steam and may change; every mismatch returns its own error rather than an empty list.
 */
import { canonicalAppId, type InputItem } from './input.ts';
import { cleanLine } from './normalize.ts';

/** UA: Найбільший розмір файлу бібліотеки в байтах. / EN: The maximum library file size in bytes. */
export const LIBRARY_FILE_SIZE_LIMIT = 50 * 1024 * 1024;

/** UA: Ідентифікатор елемента з даними сторінки. / EN: The id of the page-data element. */
const DATA_ID = /valve-ssr-data/gi;

/** UA: Відкривальний тег елемента з даними сторінки (перевіряється лише на вирізаному тегу). / EN: The opening tag of the page-data element (checked on an isolated tag only). */
const DATA_TAG = /^<script\b[^>]*\bid\s*=\s*["']?valve-ssr-data["']?[^>]*>$/i;

/**
 * UA: Найбільша довжина відкривального тегу ліворуч і праворуч від ідентифікатора. Пошук іде лише в цьому вікні, тож
 *     час розбору лінійний за розміром файлу за будь-якого вмісту.
 * EN: The maximum opening-tag length to the left and right of the id. The search stays within this window, so parsing
 *     time is linear in the file size whatever the content.
 */
const TAG_WINDOW = 4096;

/** UA: Закривальний тег скрипту. / EN: The script closing tag. */
const SCRIPT_END = /<\/script\s*>/i;

/** UA: Ключ запиту зі списком ігор акаунта. / EN: The key of the query holding the account's game list. */
const OWNED_GAMES_QUERY = 'OwnedGames';

/** UA: Ключ запиту зі списком бажаного. / EN: The key of the query holding the wishlist. */
const WISHLIST_QUERY = 'WishlistSortedFiltered';

/** UA: Ключ запиту з даними гри в крамниці. / EN: The key of the query holding a store item's data. */
const STORE_ITEM_QUERY = 'StoreItem';

/** UA: Звідки список у файлі. / EN: Where the list in the file comes from. */
export type LibrarySource = 'library' | 'wishlist';

export type LibraryError =
  /** UA: Елемента з даними немає: файл збережено не як «лише HTML» або це не сторінка бібліотеки. / EN: No data element: the file was not saved as “HTML only”, or it is not a library page. */
  | 'no-page-data'
  /** UA: Дані сторінки не читаються як JSON. / EN: The page data cannot be read as JSON. */
  | 'bad-page-data'
  /** UA: У даних немає ні бібліотеки, ні списку бажаного (це інша сторінка, або формат Steam змінився). / EN: The data hold neither a library nor a wishlist (another page, or Steam's format has changed). */
  | 'no-game-list'
  /** UA: Список ігор порожній. / EN: The game list is empty. */
  | 'empty-game-list';

export type LibraryResult = { ok: true; source: LibrarySource; items: InputItem[] } | { ok: false; error: LibraryError };

/**
 * UA: Витягує текст елемента з даними сторінки. JSON у ньому не містить послідовності `</`, тож межа — перший
 *     закривальний тег скрипту після відкривального.
 * EN: Extracts the text of the page-data element. Its JSON never contains the `</` sequence, so the boundary is the
 *     first script closing tag after the opening one.
 */
function extractDataText(html: string): string | undefined {
  const start = findDataTagEnd(html);
  if (start === undefined) return undefined;
  const close = SCRIPT_END.exec(html.slice(start));
  return close ? html.slice(start, start + close.index) : undefined;
}

/**
 * UA: Позиція одразу після відкривального тегу елемента з даними. Спершу шукається сам ідентифікатор, далі — межі
 *     тегу в обмеженому вікні довкола нього, і лише вирізаний тег перевіряється регулярним виразом.
 * EN: The position right after the opening tag of the page-data element. The id itself is found first, then the tag
 *     bounds within a limited window around it, and only the isolated tag is checked with the regular expression.
 */
function findDataTagEnd(html: string): number | undefined {
  DATA_ID.lastIndex = 0;
  for (let m = DATA_ID.exec(html); m; m = DATA_ID.exec(html)) {
    const at = m.index;
    const leftFrom = Math.max(0, at - TAG_WINDOW);
    const openRel = html.slice(leftFrom, at).lastIndexOf('<');
    const closeRel = html.slice(at, at + TAG_WINDOW).indexOf('>');
    if (openRel >= 0 && closeRel >= 0) {
      const end = at + closeRel + 1;
      if (DATA_TAG.test(html.slice(leftFrom + openRel, end))) return end;
    }
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** UA: Розбирає JSON без винятків; `undefined` — некоректний JSON. / EN: Parses JSON without throwing; `undefined` means invalid JSON. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

interface FoundList {
  source: LibrarySource;
  records: unknown[];
  /** UA: Назви ігор із запитів `StoreItem` за App ID. / EN: Game titles from the `StoreItem` queries by App ID. */
  storeNames: Map<string, string>;
}

/**
 * UA: Знаходить список ігор у стані запитів сторінки: спершу бібліотеку, далі список бажаного.
 * EN: Finds the game list in the page's query state: the library first, then the wishlist.
 */
function findGameList(pageData: Record<string, unknown>): FoundList | 'bad' | undefined {
  const renderContext = pageData.renderContext;
  if (!isRecord(renderContext) || typeof renderContext.queryData !== 'string') return undefined;
  const queryData = parseJson(renderContext.queryData);
  if (!isRecord(queryData)) return 'bad';
  if (!Array.isArray(queryData.queries)) return undefined;

  let owned: unknown[] | undefined;
  let wishlist: unknown[] | undefined;
  const storeNames = new Map<string, string>();

  for (const query of queryData.queries) {
    if (!isRecord(query) || !Array.isArray(query.queryKey)) continue;
    const key = query.queryKey[0];
    const state = query.state;
    if (!isRecord(state)) continue;
    const data = state.data;

    if (key === OWNED_GAMES_QUERY && Array.isArray(data)) {
      owned ??= data;
    } else if (key === WISHLIST_QUERY && isRecord(data) && Array.isArray(data.items)) {
      wishlist ??= data.items;
    } else if (key === STORE_ITEM_QUERY && query.queryKey[2] === 'default_info' && isRecord(data)) {
      const appId = typeof data.appid === 'number' || typeof data.appid === 'string' ? canonicalAppId(data.appid) : undefined;
      if (appId && typeof data.name === 'string') storeNames.set(appId, data.name);
    }
  }

  if (owned) return { source: 'library', records: owned, storeNames };
  if (wishlist) return { source: 'wishlist', records: wishlist, storeNames };
  return undefined;
}

export function parseLibraryHtml(html: string): LibraryResult {
  const dataText = extractDataText(html);
  if (dataText === undefined) return { ok: false, error: 'no-page-data' };

  const pageData = parseJson(dataText);
  if (!isRecord(pageData)) return { ok: false, error: 'bad-page-data' };

  const found = findGameList(pageData);
  if (found === 'bad') return { ok: false, error: 'bad-page-data' };
  if (!found) return { ok: false, error: 'no-game-list' };

  const items: InputItem[] = [];
  const seen = new Set<string>();
  for (const record of found.records) {
    if (!isRecord(record)) continue;
    const appId =
      typeof record.appid === 'number' || typeof record.appid === 'string' ? canonicalAppId(record.appid) : undefined;
    if (!appId || seen.has(appId)) continue;
    seen.add(appId);
    const rawName = typeof record.name === 'string' ? record.name : (found.storeNames.get(appId) ?? '');
    const name = cleanLine(rawName);
    items.push(name ? { appId, title: name, label: name } : { appId, label: `App ID ${appId}` });
  }

  return items.length > 0 ? { ok: true, source: found.source, items } : { ok: false, error: 'empty-game-list' };
}
