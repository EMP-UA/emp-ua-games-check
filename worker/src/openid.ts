/**
 * UA: Вхід через Steam за протоколом OpenID 2.0: адреса переходу на сайт Steam і перевірка відповіді.
 *     Steam повертає лише SteamID (номер профілю); пароль вводиться на сайті Steam і сюди не потрапляє.
 *     Відповідь приймається лише після всіх перевірок:
 *     - режим `id_res`, простір імен OpenID 2.0, сервер входу — саме Steam;
 *     - `return_to` — одна з адрес повернення цього Worker;
 *     - `claimed_id` і `identity` однакові й мають вигляд `https://steamcommunity.com/openid/id/<SteamID64>`;
 *     - підписано всі поля, від яких залежить результат;
 *     - `response_nonce` не старший за `NONCE_MAX_AGE_S`;
 *     - сам Steam підтверджує підпис запитом `check_authentication` (`is_valid:true`); відповідь одноразова, тож
 *       повторно використати її не можна.
 * EN: Steam sign-in over OpenID 2.0: the redirect address to Steam's site and the answer verification.
 *     Steam returns only the SteamID (a profile number); the password is entered on Steam's site and never reaches here.
 *     The answer is accepted only after every check:
 *     - mode `id_res`, the OpenID 2.0 namespace, the sign-in server is Steam itself;
 *     - `return_to` is one of this Worker's return addresses;
 *     - `claimed_id` and `identity` are equal and look like `https://steamcommunity.com/openid/id/<SteamID64>`;
 *     - every field the result depends on is signed;
 *     - `response_nonce` is no older than `NONCE_MAX_AGE_S`;
 *     - Steam itself confirms the signature through a `check_authentication` request (`is_valid:true`); the answer is
 *       single-use, so it cannot be replayed.
 */

export const STEAM_OPENID_ENDPOINT = 'https://steamcommunity.com/openid/login';
const OPENID_NS = 'http://specs.openid.net/auth/2.0';
const IDENTIFIER_SELECT = 'http://specs.openid.net/auth/2.0/identifier_select';
const CLAIMED_ID = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656119\d{10})$/;
const REQUIRED_SIGNED = ['op_endpoint', 'claimed_id', 'identity', 'return_to', 'response_nonce', 'assoc_handle'];

/** UA: Найбільший вік відповіді Steam, секунди. / EN: The maximum age of Steam's answer, seconds. */
export const NONCE_MAX_AGE_S = 5 * 60;

/** UA: Адреса переходу на сторінку входу Steam. / EN: The redirect address to Steam's sign-in page. */
export function steamLoginUrl(returnTo: string, realm: string): string {
  const p = new URLSearchParams({
    'openid.ns': OPENID_NS,
    'openid.mode': 'checkid_setup',
    'openid.return_to': returnTo,
    'openid.realm': realm,
    'openid.identity': IDENTIFIER_SELECT,
    'openid.claimed_id': IDENTIFIER_SELECT,
  });
  return `${STEAM_OPENID_ENDPOINT}?${p.toString()}`;
}

export type OpenIdResult = { ok: true; steamId: string } | { ok: false; reason: 'cancelled' | 'not-verified' | 'unavailable' };

/**
 * UA: Перевіряє відповідь Steam. `allowedReturnTo` — адреси повернення цього Worker; `fetchFn` — для тестів.
 * EN: Verifies Steam's answer. `allowedReturnTo` are this Worker's return addresses; `fetchFn` is for tests.
 */
export async function verifySteamAnswer(
  params: URLSearchParams,
  allowedReturnTo: readonly string[],
  now: Date = new Date(),
  fetchFn: typeof fetch = fetch,
): Promise<OpenIdResult> {
  const get = (name: string) => params.get(`openid.${name}`) ?? '';

  if (get('mode') === 'cancel') return { ok: false, reason: 'cancelled' };
  if (get('mode') !== 'id_res') return { ok: false, reason: 'not-verified' };
  if (get('ns') !== OPENID_NS) return { ok: false, reason: 'not-verified' };
  if (get('op_endpoint') !== STEAM_OPENID_ENDPOINT) return { ok: false, reason: 'not-verified' };
  if (!allowedReturnTo.includes(get('return_to'))) return { ok: false, reason: 'not-verified' };

  const claimed = get('claimed_id');
  const match = CLAIMED_ID.exec(claimed);
  if (!match || get('identity') !== claimed) return { ok: false, reason: 'not-verified' };

  const signed = new Set(get('signed').split(','));
  if (!REQUIRED_SIGNED.every(f => signed.has(f)) || !get('sig')) return { ok: false, reason: 'not-verified' };

  // UA: Початок nonce — час видачі у форматі ISO 8601 (UTC). / EN: The nonce starts with its issue time in ISO 8601 (UTC).
  const issued = Date.parse(get('response_nonce').slice(0, 20));
  if (!Number.isFinite(issued)) return { ok: false, reason: 'not-verified' };
  const age = (now.getTime() - issued) / 1000;
  if (age > NONCE_MAX_AGE_S || age < -60) return { ok: false, reason: 'not-verified' };

  // UA: Steam перевіряє підпис сам; передаються лише поля openid.* з режимом check_authentication.
  // EN: Steam checks the signature itself; only the openid.* fields are sent, with the check_authentication mode.
  const body = new URLSearchParams();
  for (const [name, value] of params) if (name.startsWith('openid.')) body.append(name, value);
  body.set('openid.mode', 'check_authentication');

  let text: string;
  try {
    const res = await fetchFn(STEAM_OPENID_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!res.ok) return { ok: false, reason: 'unavailable' };
    text = await res.text();
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
  const valid = text.split('\n').some(line => line.trim() === 'is_valid:true');
  return valid ? { ok: true, steamId: match[1] } : { ok: false, reason: 'not-verified' };
}
