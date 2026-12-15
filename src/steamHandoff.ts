/**
 * UA: Передача списку ігор після входу через Steam від Worker (`worker/`) до сторінки перевірки.
 *     Worker не зберігає ні SteamID, ні список і не ставить cookies. Після входу він віддає проміжну сторінку, а її
 *     скрипт кладе дані в `sessionStorage` вкладки під ключем `STEAM_HANDOFF_KEY` і відкриває сторінку перевірки.
 *     Сторінка перевірки читає запис і відразу його видаляє (`takeSteamHandoff`), тож у вкладці він живе лише мить.
 *     Формат спільний для Worker і сторінки; невідома версія чи пошкоджений запис відкидаються.
 * EN: Handing the game list over from the Worker (`worker/`) to the check page after a Steam sign-in.
 *     The Worker stores neither the SteamID nor the list and sets no cookies. After the sign-in it serves an
 *     intermediate page whose script puts the data into the tab's `sessionStorage` under `STEAM_HANDOFF_KEY` and opens
 *     the check page. The check page reads the entry and deletes it at once (`takeSteamHandoff`), so it lives in the tab
 *     only for a moment. The format is shared by the Worker and the page; an unknown version or a damaged entry is dropped.
 */
import { canonicalAppId, type InputItem } from './input.ts';
import { cleanLine } from './normalize.ts';

/** UA: Ключ запису в `sessionStorage`. / EN: The `sessionStorage` entry key. */
export const STEAM_HANDOFF_KEY = 'emp-ua-games-check:steam';

/** UA: Версія формату запису. / EN: The entry format version. */
export const STEAM_HANDOFF_VERSION = 1;

/** UA: Найбільша кількість ігор у записі. / EN: The maximum number of games in an entry. */
export const STEAM_HANDOFF_GAME_LIMIT = 100_000;

/** UA: Найбільша довжина назви гри. / EN: The maximum game title length. */
const TITLE_LIMIT = 300;

export type SteamHandoffError =
  /** UA: Людина скасувала вхід на сайті Steam. / EN: The person cancelled the sign-in on Steam's site. */
  | 'cancelled'
  /** UA: Steam не підтвердив вхід (відповідь неправильна, застаріла чи вже використана). / EN: Steam did not confirm the sign-in (the answer is malformed, stale or already used). */
  | 'not-verified'
  /** UA: «Подробиці ігор» профілю приховано, тож Steam не віддає список. / EN: The profile's “Game details” are private, so Steam returns no list. */
  | 'private'
  /** UA: Бібліотека порожня. / EN: The library is empty. */
  | 'empty'
  /** UA: Вичерпано добову межу входів на весь сайт. / EN: The site-wide daily sign-in cap is reached. */
  | 'limit'
  /** UA: Steam недоступний або відповів помилкою. / EN: Steam is unavailable or answered with an error. */
  | 'unavailable';

export const STEAM_HANDOFF_ERRORS: readonly SteamHandoffError[] = [
  'cancelled',
  'not-verified',
  'private',
  'empty',
  'limit',
  'unavailable',
];

/** UA: Одна гра: App ID і назва (`n`). / EN: One game: App ID and title (`n`). */
export interface SteamHandoffGame {
  id: number;
  n: string;
}

export type SteamHandoff =
  | { v: typeof STEAM_HANDOFF_VERSION; ok: true; games: SteamHandoffGame[] }
  | { v: typeof STEAM_HANDOFF_VERSION; ok: false; error: SteamHandoffError };

/**
 * UA: Читає запис передачі (рядок JSON) і перетворює ігри на `InputItem`. `undefined` — запису немає або він пошкоджений.
 * EN: Reads a handoff entry (a JSON string) and turns the games into `InputItem`. `undefined` means no entry or a damaged one.
 */
export function readSteamHandoff(
  text: string | null | undefined,
): { ok: true; items: InputItem[] } | { ok: false; error: SteamHandoffError } | undefined {
  if (!text) return undefined;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!data || typeof data !== 'object') return undefined;
  const d = data as Record<string, unknown>;
  if (d.v !== STEAM_HANDOFF_VERSION) return undefined;
  if (d.ok === false) {
    return STEAM_HANDOFF_ERRORS.includes(d.error as SteamHandoffError)
      ? { ok: false, error: d.error as SteamHandoffError }
      : undefined;
  }
  if (d.ok !== true || !Array.isArray(d.games)) return undefined;

  const items: InputItem[] = [];
  const seen = new Set<string>();
  for (const g of d.games.slice(0, STEAM_HANDOFF_GAME_LIMIT)) {
    if (!g || typeof g !== 'object') continue;
    const appId = canonicalAppId((g as Record<string, unknown>).id as number);
    if (!appId || seen.has(appId)) continue;
    seen.add(appId);
    const rawTitle = (g as Record<string, unknown>).n;
    const title = typeof rawTitle === 'string' ? cleanLine(rawTitle).slice(0, TITLE_LIMIT) : '';
    items.push(title ? { appId, title, label: title } : { appId, label: appId });
  }
  return items.length > 0 ? { ok: true, items } : { ok: false, error: 'empty' };
}

/**
 * UA: Забирає запис передачі з `sessionStorage`: читає й відразу видаляє. Помилки сховища (вимкнене, приватний режим)
 *     означають «запису немає».
 * EN: Takes the handoff entry from `sessionStorage`: reads it and deletes it at once. Storage errors (disabled,
 *     private mode) mean “no entry”.
 */
export function takeSteamHandoff(): ReturnType<typeof readSteamHandoff> {
  let text: string | null = null;
  try {
    text = sessionStorage.getItem(STEAM_HANDOFF_KEY);
    sessionStorage.removeItem(STEAM_HANDOFF_KEY);
  } catch {
    return undefined;
  }
  return readSteamHandoff(text);
}
