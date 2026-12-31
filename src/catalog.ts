/**
 * UA: Ширша перевірка: службовий каталог, який сайт games.emp-ua.com публікує як `/check-catalog.json` (формат — у
 *     LOGIC.md). Це ігри, яких немає в базі, але хоча б один розробник чи видавець яких уже має позицію в базі компаній, і
 *     ігри з офіційною українською локалізацією, жодної компанії яких ще не досліджено (рівня вони не мають).
 *     Самі ігри не досліджувались: рівень зв'язків гри — найгірший серед її компаній, а кожна компанія має власний рівень
 *     (або позначку «не досліджено»). «Не виявлено» показується лише тоді, коли розробник і видавець гри відомі й досліджені всі.
 *     Каталог перевіряється перед використанням так само, як індекс бази: невідома версія формату чи неправильна
 *     структура — помилка; запис із неправильним полем відкидається; рядки виводяться лише як текст.
 *     Зіставлення — лише для ігор, яких немає в базі: точний збіг за App ID; за нормалізованою назвою — лише для рядків
 *     без App ID (усі ігри каталогу мають власний App ID, а однакову назву мають різні ігри). Українська назва зі Steam
 *     діє нарівні з основною. Нечіткого пошуку немає.
 * EN: The wider check: the service catalogue that games.emp-ua.com publishes as `/check-catalog.json` (the format is in
 *     LOGIC.md). These are games that are not in the database but have at least one developer or publisher with a stance
 *     in the companies database, and games with an official Ukrainian localization none of whose companies has been
 *     researched yet (they have no level). The games themselves were not researched: a game's links level is the worst among its
 *     companies, and every company has its own level (or the “not researched” mark). “No ties found” is shown only when
 *     both the developer and the publisher of the game are known and all of them have been researched.
 *     The catalogue is validated before use just like the database index: an unknown format version or a malformed
 *     structure is an error; an entry with a malformed field is rejected; strings are rendered as text only.
 *     Matching covers only games that are not in the database: an exact App ID match; a normalised-title match only for
 *     lines without an App ID (every catalogue game has its own App ID, and different games share a title). The Ukrainian
 *     title from Steam counts on a par with the main one. There is no fuzzy matching.
 */
import type { LinksLevel } from './gameIndex.ts';
import type { InputItem } from './input.ts';
import { CATEGORIES } from './match.ts';
import type { Category } from './match.ts';
import { normalizeTitle } from './normalize.ts';

/** UA: Підтримувана версія формату каталогу. / EN: The supported catalogue format version. */
export const CATALOG_FORMAT_VERSION = 2;

const LINKS_LEVELS: ReadonlySet<string> = new Set<LinksLevel>(['none', 'probable', 'direct']);
const APP_ID = /^\d{1,10}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** UA: Ідентифікатор запису компанії для `co=`. / EN: A company record id for `co=`. */
const COMPANY_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** UA: Найбільша довжина текстового поля. / EN: The maximum length of a text field. */
const TEXT_LIMIT = 500;
/** UA: Найбільша кількість компаній у ролі для однієї гри. / EN: The maximum number of companies in one role for a game. */
const ROLE_LIMIT = 50;

/**
 * UA: Фільтр таблиці бази за компанією: `?dev=` чи `?pub=` — ігри, де компанія є розробником чи видавцем; `?co=` — ігри
 *     компанії разом із її дочірніми компаніями (за записом у базі компаній), коли сама компанія в таблиці не названа або
 *     фільтр однієї ролі не охоплює всіх її ігор.
 * EN: A database-table filter by company: `?dev=` or `?pub=` — games where the company is the developer or publisher;
 *     `?co=` — the games of the company together with its subsidiaries (by its companies-database record), when the
 *     company itself is not named in the table or the filter of one role does not cover all of its games.
 */
export interface CompanyFilter {
  key: 'dev' | 'pub' | 'co';
  value: string;
}

/** UA: Компанія з каталогу. / EN: A company from the catalogue. */
export interface CatalogCompany {
  /** UA: Назва, як у Steam. / EN: The name as in Steam. */
  name: string;
  /** UA: Рівень зв'язків компанії; відсутній — компанію не досліджено. / EN: The company's links level; absent — not researched. */
  links?: LinksLevel;
  /**
   * UA: Фільтр таблиці бази з іграми цієї компанії чи її дочірніх компаній, коли такі ігри є в таблиці.
   * EN: The database-table filter for the games of this company or its subsidiaries, when the table holds such games.
   */
  filter?: CompanyFilter;
}

/** UA: Гра з каталогу. / EN: A game from the catalogue. */
export interface CatalogGame {
  appId: string;
  /** UA: Назва, як у Steam. / EN: The title as in Steam. */
  title: string;
  /** UA: Українська назва зі Steam, коли вона є. / EN: The Ukrainian title from Steam, when there is one. */
  titleUk?: string;
  /**
   * UA: Рівень зв'язків гри — найгірший серед її компаній; відсутній — жодної компанії не досліджено, а в каталозі гра є
   *     через офіційну українську локалізацію.
   * EN: The game's links level — the worst among its companies; absent — none of its companies has been researched, and the
   *     game is in the catalogue for its official Ukrainian localization.
   */
  links?: LinksLevel;
  developers: CatalogCompany[];
  publishers: CatalogCompany[];
  /**
   * UA: Компанія гри, через яку рівень підвищено до підтверджених зв'язків: сама вона має ймовірні зв'язки лише як
   *     власність власника з підтвердженими, а гра вийшла вже після її переходу під цього власника (як у базі ігор).
   * EN: The game's company through which the level was raised to confirmed ties: the company itself has probable ties only
   *     as the property of an owner with confirmed ones, and the game came out after it came under that owner (as in the
   *     games database).
   */
  ownerRaised?: CatalogCompany;
}

export interface GameCatalog {
  /** UA: Дата службового каталогу (РРРР-ММ-ДД). / EN: The service catalogue date (YYYY-MM-DD). */
  updated: string;
  games: CatalogGame[];
  /** UA: Кількість відкинутих записів (ігор і компаній). / EN: The number of rejected entries (games and companies). */
  rejected: number;
}

export class CatalogFormatError extends Error {
  override name = 'CatalogFormatError';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= TEXT_LIMIT;
}

/** UA: Компанія з каталогу або `undefined`, якщо запис неправильний. / EN: A catalogue company, or `undefined` when the entry is malformed. */
function readCompany(raw: unknown): CatalogCompany | undefined {
  if (!isRecord(raw) || !isText(raw.n)) return undefined;
  if (raw.l !== undefined && (typeof raw.l !== 'string' || !LINKS_LEVELS.has(raw.l))) return undefined;
  const company: CatalogCompany = { name: raw.n };
  if (raw.l !== undefined) company.links = raw.l as LinksLevel;
  if (raw.f !== undefined) {
    if (!isText(raw.f)) return undefined;
    const m = /^(dev|pub|co)=(.+)$/s.exec(raw.f);
    if (!m || (m[1] === 'co' && !COMPANY_ID.test(m[2]))) return undefined;
    company.filter = { key: m[1] as CompanyFilter['key'], value: m[2] };
  }
  return company;
}

/** UA: Номери компаній ролі → компанії; `undefined`, якщо номер неправильний. / EN: A role's company numbers → companies; `undefined` when a number is malformed. */
function readRole(raw: unknown, companies: (CatalogCompany | undefined)[]): CatalogCompany[] | undefined {
  if (!Array.isArray(raw) || raw.length > ROLE_LIMIT) return undefined;
  const list: CatalogCompany[] = [];
  for (const i of raw) {
    if (!Number.isInteger(i) || i < 0) return undefined;
    const company = companies[i as number];
    if (!company) return undefined;
    if (!list.includes(company)) list.push(company);
  }
  return list;
}

/**
 * UA: Перевіряє й читає каталог. Невідома версія формату чи неправильна структура — `CatalogFormatError`;
 *     окремі неправильні записи відкидаються й рахуються в `rejected` (гра з неправильною компанією теж відкидається).
 * EN: Validates and reads the catalogue. An unknown format version or a malformed structure throws `CatalogFormatError`;
 *     individual malformed entries are rejected and counted in `rejected` (a game with a malformed company is rejected too).
 */
export function readCatalog(json: unknown): GameCatalog {
  if (!isRecord(json)) throw new CatalogFormatError('The catalogue is not an object.');
  if (json.v !== CATALOG_FORMAT_VERSION) throw new CatalogFormatError(`Unsupported catalogue format version: ${String(json.v)}.`);
  if (typeof json.updated !== 'string' || !DATE.test(json.updated)) throw new CatalogFormatError('The catalogue has no date.');
  if (!Array.isArray(json.c)) throw new CatalogFormatError('The catalogue has no company list.');
  if (!Array.isArray(json.games)) throw new CatalogFormatError('The catalogue has no game list.');

  let rejected = 0;
  const companies = json.c.map(raw => {
    const company = readCompany(raw);
    if (!company) rejected++;
    return company;
  });

  const games: CatalogGame[] = [];
  const appIds = new Set<string>();
  for (const raw of json.games) {
    const game = isRecord(raw) ? readGame(raw, companies) : undefined;
    if (!game || appIds.has(game.appId)) {
      rejected++;
      continue;
    }
    appIds.add(game.appId);
    games.push(game);
  }
  return { updated: json.updated, games, rejected };
}

function readGame(raw: Record<string, unknown>, companies: (CatalogCompany | undefined)[]): CatalogGame | undefined {
  if (typeof raw.id !== 'string' || !APP_ID.test(raw.id) || !isText(raw.t)) return undefined;
  if (raw.n !== undefined && !isText(raw.n)) return undefined;
  if (raw.l !== undefined && (typeof raw.l !== 'string' || !LINKS_LEVELS.has(raw.l))) return undefined;
  const developers = readRole(raw.d, companies);
  const publishers = readRole(raw.p, companies);
  if (!developers || !publishers || developers.length + publishers.length === 0) return undefined;
  const game: CatalogGame = { appId: raw.id, title: raw.t, developers, publishers };
  if (raw.n !== undefined) game.titleUk = raw.n;
  if (raw.l !== undefined) game.links = raw.l as LinksLevel;
  if (raw.o !== undefined) {
    const company = Number.isInteger(raw.o) && (raw.o as number) >= 0 ? companies[raw.o as number] : undefined;
    if (!company || raw.l !== 'direct' || (!developers.includes(company) && !publishers.includes(company))) return undefined;
    game.ownerRaised = company;
  }
  return game;
}

/**
 * UA: Категорія гри каталогу: категорії бази й `new` — гру не проаналізовано, але вона має офіційну українську.
 * EN: A catalogue game's category: the database categories and `new` — the game is not analysed but has official Ukrainian.
 */
export type CatalogCategory = Category | 'new';

/** UA: Порядок показу. / EN: The display order. */
export const CATALOG_CATEGORIES: readonly CatalogCategory[] = [...CATEGORIES, 'new'];

/**
 * UA: Визначає категорію гри каталогу:
 *     `direct` / `probable` — рівень гри: зв'язки вже виявлено, хоч би якими були решта її компаній;
 *     `pending` — у досліджених компаній зв'язків не виявлено, але не всіх розробників і видавців гри досліджено або
 *                 розробника чи видавця не вказано в Steam;
 *     `none` — розробника й видавця вказано, усіх їх досліджено, зв'язків не виявлено;
 *     `new` — рівня немає.
 * EN: Determines the category of a catalogue game:
 *     `direct` / `probable` — the game's level: ties are already found, whatever its other companies are;
 *     `pending` — no ties found for the researched companies, but not every developer and publisher has been researched,
 *                 or the developer or publisher is not listed on Steam;
 *     `none` — the developer and publisher are listed, all of them have been researched, no ties found;
 *     `new` — there is no level.
 */
export function catalogCategoryOf(game: CatalogGame): CatalogCategory {
  if (!game.links) return 'new';
  if (game.links !== 'none') return game.links;
  const complete = (companies: CatalogCompany[]) => companies.length > 0 && companies.every(company => company.links);
  return complete(game.developers) && complete(game.publishers) ? 'none' : 'pending';
}

/** UA: Гра каталогу, знайдена у списку користувача. / EN: A catalogue game found in the user's list. */
export interface CatalogMatch {
  game: CatalogGame;
  category: CatalogCategory;
  /** UA: Знайдено лише за назвою. / EN: Found by title only. */
  byTitle: boolean;
}

export interface CatalogMatchResult {
  /** UA: Знайдені ігри каталогу, кожна один раз, у порядку каталогу. / EN: The catalogue games found, each once, in catalogue order. */
  matched: CatalogMatch[];
  /** UA: Ігри, яких немає ні в базі, ні в каталозі. / EN: Games that are in neither the database nor the catalogue. */
  notFound: InputItem[];
  counts: Record<CatalogCategory, number>;
}

export interface CatalogMatcher {
  /** UA: Приймає лише ігри, яких немає в базі (`MatchResult.notFound`). / EN: Takes only games that are not in the database (`MatchResult.notFound`). */
  match(items: readonly InputItem[]): CatalogMatchResult;
}

/** UA: Готує пошукові таблиці каталогу. / EN: Prepares the catalogue lookup tables. */
export function createCatalogMatcher(catalog: GameCatalog): CatalogMatcher {
  const byAppId = new Map<string, CatalogGame>();
  const byTitle = new Map<string, CatalogGame[]>();
  const order = new Map<CatalogGame, number>();
  catalog.games.forEach((game, i) => {
    order.set(game, i);
    byAppId.set(game.appId, game);
    const keys = new Set([game.title, game.titleUk ?? ''].map(normalizeTitle));
    for (const key of keys) {
      if (!key) continue;
      const list = byTitle.get(key);
      if (!list) byTitle.set(key, [game]);
      else list.push(game);
    }
  });

  return {
    match(items) {
      const found = new Map<CatalogGame, boolean>();
      const notFound: InputItem[] = [];
      for (const item of items) {
        if (item.appId) {
          const game = byAppId.get(item.appId);
          if (game) found.set(game, true);
          else notFound.push(item);
          continue;
        }
        const key = item.title ? normalizeTitle(item.title) : '';
        const titleGames = key ? byTitle.get(key) : undefined;
        if (titleGames) {
          for (const game of titleGames) if (!found.has(game)) found.set(game, false);
          continue;
        }
        notFound.push(item);
      }

      const counts: Record<CatalogCategory, number> = { direct: 0, probable: 0, pending: 0, none: 0, new: 0 };
      const matched = [...found.entries()]
        .sort(([a], [b]) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
        .map(([game, byId]): CatalogMatch => {
          const category = catalogCategoryOf(game);
          counts[category]++;
          return { game, category, byTitle: !byId };
        });
      return { matched, notFound, counts };
    },
  };
}
