/**
 * UA: Індекс бази ігор, який сайт games.emp-ua.com публікує як `/check-index.json` (формат — у LOGIC.md).
 *     Індекс перевіряється перед використанням: запис із неправильним полем не потрапляє до звірки, а рядки
 *     з індексу на сторінці виводяться лише як текст.
 * EN: The games database index that games.emp-ua.com publishes as `/check-index.json` (the format is in LOGIC.md).
 *     The index is validated before use: an entry with a malformed field is left out of the check, and strings from
 *     the index are only ever rendered as text on the page.
 */

/** UA: Підтримувана версія формату індексу. / EN: The supported index format version. */
export const INDEX_FORMAT_VERSION = 1;

/** UA: Рівень зв'язків гри з країною-агресором. / EN: A game's level of ties to the aggressor state. */
export type LinksLevel = 'none' | 'probable' | 'direct';

const LINKS_LEVELS: ReadonlySet<string> = new Set<LinksLevel>(['none', 'probable', 'direct']);

/** UA: Гра з індексу бази. / EN: A game from the database index. */
export interface IndexGame {
  /** UA: Назва (українська). / EN: Title (Ukrainian). */
  title: string;
  /** UA: Англійська назва, коли відрізняється. / EN: English title, when it differs. */
  titleEn?: string;
  /** UA: Steam App ID. / EN: Steam App ID. */
  appId?: string;
  /** UA: Рівень зв'язків; відсутній — оцінку не завершено. / EN: Links level; absent — assessment not finished. */
  links?: LinksLevel;
  developer?: string;
  publisher?: string;
  /** UA: Значення параметра `?game=` картки гри в таблиці бази. / EN: The `?game=` value of the game's card in the database table. */
  slug: string;
  /** UA: Збір даних про зв'язки гри триває. / EN: Data collection on the game's ties is in progress. */
  pending: boolean;
}

export interface GameIndex {
  /** UA: Дата даних індексу (РРРР-ММ-ДД): найпізніша перевірка позицій у базі. / EN: The index data date (YYYY-MM-DD): the latest stance check in the database. */
  built: string;
  games: IndexGame[];
  /** UA: Записи, відкинуті через неправильні поля. / EN: Entries rejected because of malformed fields. */
  rejected: number;
}

/** UA: Індекс має неочікуваний формат. / EN: The index has an unexpected format. */
export class IndexFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IndexFormatError';
  }
}

/** UA: Значення `?game=` — латиниця в нижньому регістрі, цифри й дефіси. / EN: A `?game=` value: lowercase Latin letters, digits and hyphens. */
const SLUG = /^[a-z0-9][a-z0-9-]{0,199}$/;
const APP_ID = /^[1-9]\d{0,9}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** UA: Найбільша довжина текстового поля запису. / EN: The maximum length of an entry's text field. */
const TEXT_LIMIT = 500;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** UA: Текстове поле: відсутнє, або непорожній рядок у межах ліміту; інакше `false`. / EN: A text field: absent, or a non-empty string within the limit; otherwise `false`. */
function optionalText(value: unknown): string | undefined | false {
  if (value === undefined) return undefined;
  return typeof value === 'string' && value.length > 0 && value.length <= TEXT_LIMIT ? value : false;
}

function readEntry(raw: unknown): IndexGame | undefined {
  if (!isRecord(raw)) return undefined;
  const title = optionalText(raw.t);
  const titleEn = optionalText(raw.te);
  const developer = optionalText(raw.d);
  const publisher = optionalText(raw.p);
  if (!title || titleEn === false || developer === false || publisher === false) return undefined;
  if (typeof raw.q !== 'string' || !SLUG.test(raw.q)) return undefined;
  if (raw.id !== undefined && (typeof raw.id !== 'string' || !APP_ID.test(raw.id))) return undefined;
  if (raw.l !== undefined && (typeof raw.l !== 'string' || !LINKS_LEVELS.has(raw.l))) return undefined;
  if (raw.u !== undefined && raw.u !== 1) return undefined;

  const game: IndexGame = { title, slug: raw.q, pending: raw.u === 1 };
  if (titleEn) game.titleEn = titleEn;
  if (raw.id !== undefined) game.appId = raw.id;
  if (raw.l !== undefined) game.links = raw.l as LinksLevel;
  if (developer) game.developer = developer;
  if (publisher) game.publisher = publisher;
  return game;
}

/**
 * UA: Перевіряє й читає індекс. Невідома версія формату чи неправильна структура — `IndexFormatError`;
 *     окремі неправильні записи відкидаються й рахуються в `rejected`.
 * EN: Validates and reads the index. An unknown format version or a malformed structure throws `IndexFormatError`;
 *     individual malformed entries are rejected and counted in `rejected`.
 */
export function readIndex(json: unknown): GameIndex {
  if (!isRecord(json)) throw new IndexFormatError('The index is not an object.');
  if (json.v !== INDEX_FORMAT_VERSION) throw new IndexFormatError(`Unsupported index format version: ${String(json.v)}.`);
  if (typeof json.built !== 'string' || !DATE.test(json.built)) throw new IndexFormatError('The index has no data date.');
  if (!Array.isArray(json.games)) throw new IndexFormatError('The index has no game list.');

  const games: IndexGame[] = [];
  const slugs = new Set<string>();
  let rejected = 0;
  for (const raw of json.games) {
    const game = readEntry(raw);
    if (!game || slugs.has(game.slug)) {
      rejected++;
      continue;
    }
    slugs.add(game.slug);
    games.push(game);
  }
  return { built: json.built, games, rejected };
}
