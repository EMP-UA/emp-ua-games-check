/**
 * UA: Список ігор акаунта через Steam Web API (`IPlayerService/GetOwnedGames`) — один виклик на перевірку.
 *     Steam віддає список лише за відкритих «Подробиць ігор» профілю; для прихованого профілю відповідь порожня
 *     (`{"response":{}}`). Список такий, яким його бачать інші: ігор, позначених як приватні, у ньому немає, а
 *     безкоштовні ігри Steam повертає лише ті, у які гравець грав (`include_played_free_games`);
 *     ігри з обмеженим профілем у крамниці — лише з `skip_unvetted_apps=false`.
 *     Ключ іде лише в адресі запиту до Steam і ніде не записується й не виводиться.
 *     З відповіді беруться лише App ID і назви.
 * EN: The account's game list through the Steam Web API (`IPlayerService/GetOwnedGames`) — one call per check.
 *     Steam returns the list only when the profile's “Game details” are public; a private profile gets an empty answer
 *     (`{"response":{}}`). The list is as others see it: games marked as private are not in it, and Steam returns
 *     only the free games the player has played (`include_played_free_games`);
 *     games with a limited store profile come back only with `skip_unvetted_apps=false`.
 *     The key goes only into the request address to Steam and is never logged or shown.
 *     Only App IDs and titles are taken from the answer.
 */
import type { SteamHandoffGame } from '../../src/steamHandoff.ts';

const OWNED_GAMES = 'https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/';

export type OwnedGamesResult = { ok: true; games: SteamHandoffGame[] } | { ok: false; reason: 'private' | 'empty' | 'unavailable' };

/** UA: Розбір відповіді `GetOwnedGames`. / EN: Parsing a `GetOwnedGames` answer. */
export function parseOwnedGames(data: unknown): OwnedGamesResult {
  const response = (data as { response?: unknown } | null)?.response;
  if (!response || typeof response !== 'object') return { ok: false, reason: 'unavailable' };
  const r = response as { game_count?: unknown; games?: unknown };
  if (r.game_count === undefined && r.games === undefined) return { ok: false, reason: 'private' };
  if (!Array.isArray(r.games) || r.games.length === 0) return { ok: false, reason: 'empty' };

  const games: SteamHandoffGame[] = [];
  for (const g of r.games) {
    const id = (g as { appid?: unknown })?.appid;
    if (!Number.isSafeInteger(id) || (id as number) <= 0) continue;
    const name = (g as { name?: unknown }).name;
    games.push({ id: id as number, n: typeof name === 'string' ? name : '' });
  }
  return games.length > 0 ? { ok: true, games } : { ok: false, reason: 'empty' };
}

/** UA: Запит списку ігор. `fetchFn` — для тестів. / EN: Requests the game list. `fetchFn` is for tests. */
export async function fetchOwnedGames(key: string, steamId: string, fetchFn: typeof fetch = fetch): Promise<OwnedGamesResult> {
  const p = new URLSearchParams({
    key,
    steamid: steamId,
    include_appinfo: 'true',
    include_played_free_games: 'true',
    skip_unvetted_apps: 'false',
    format: 'json',
  });
  try {
    const res = await fetchFn(`${OWNED_GAMES}?${p.toString()}`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return { ok: false, reason: 'unavailable' };
    return parseOwnedGames(await res.json());
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
