/**
 * UA: Тести входу через Steam: перевірка відповіді OpenID, розбір GetOwnedGames, проміжна сторінка й формат передачі.
 *     Мережа не використовується: запит check_authentication підміняється.
 * EN: Steam sign-in tests: OpenID answer verification, GetOwnedGames parsing, the intermediate page and the handoff format.
 *     No network is used: the check_authentication request is replaced.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSteamHandoff, STEAM_HANDOFF_VERSION } from '../src/steamHandoff.ts';
import { embedJson, handoffPage } from '../worker/src/handoff.ts';
import { steamLoginUrl, verifySteamAnswer } from '../worker/src/openid.ts';
import { parseOwnedGames } from '../worker/src/steam.ts';

const ORIGIN = 'https://games.emp-ua.com';
const RETURN = [`${ORIGIN}/api/steam/callback?lang=uk`, `${ORIGIN}/api/steam/callback?lang=en`];
const STEAM_ID = '76561197960287930';
const NOW = new Date('2026-12-15T20:00:00Z');

function answer(overrides: Record<string, string> = {}): URLSearchParams {
  const claimed = `https://steamcommunity.com/openid/id/${STEAM_ID}`;
  return new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'id_res',
    'openid.op_endpoint': 'https://steamcommunity.com/openid/login',
    'openid.claimed_id': claimed,
    'openid.identity': claimed,
    'openid.return_to': RETURN[0],
    'openid.response_nonce': '2026-12-15T19:59:00ZabcDEF123',
    'openid.assoc_handle': '1234567890',
    'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
    'openid.sig': 'c2lnbmF0dXJl',
    ...overrides,
  });
}

/** UA: Підміна відповіді Steam на check_authentication. / EN: A stand-in for Steam's check_authentication answer. */
function steamSays(valid: boolean, seen?: { body?: string }): typeof fetch {
  return (async (_url: string | URL | Request, init?: RequestInit) => {
    if (seen) seen.body = String(init?.body ?? '');
    return new Response(`ns:http://specs.openid.net/auth/2.0\nis_valid:${valid}\n`);
  }) as typeof fetch;
}

test('steamLoginUrl: адреса входу Steam з return_to і realm / Steam sign-in address with return_to and realm', () => {
  const u = new URL(steamLoginUrl(RETURN[0], `${ORIGIN}/`));
  assert.equal(u.origin + u.pathname, 'https://steamcommunity.com/openid/login');
  assert.equal(u.searchParams.get('openid.mode'), 'checkid_setup');
  assert.equal(u.searchParams.get('openid.return_to'), RETURN[0]);
  assert.equal(u.searchParams.get('openid.realm'), `${ORIGIN}/`);
});

test('verifySteamAnswer: правильна відповідь дає SteamID / a valid answer yields the SteamID', async () => {
  const seen: { body?: string } = {};
  const r = await verifySteamAnswer(answer(), RETURN, NOW, steamSays(true, seen));
  assert.deepEqual(r, { ok: true, steamId: STEAM_ID });
  const sent = new URLSearchParams(seen.body);
  assert.equal(sent.get('openid.mode'), 'check_authentication');
  assert.equal(sent.get('openid.sig'), 'c2lnbmF0dXJl');
});

test('verifySteamAnswer: Steam не підтвердив / Steam did not confirm', async () => {
  assert.deepEqual(await verifySteamAnswer(answer(), RETURN, NOW, steamSays(false)), { ok: false, reason: 'not-verified' });
});

test('verifySteamAnswer: скасування входу / cancelled sign-in', async () => {
  const r = await verifySteamAnswer(new URLSearchParams({ 'openid.mode': 'cancel' }), RETURN, NOW, steamSays(true));
  assert.deepEqual(r, { ok: false, reason: 'cancelled' });
});

test('verifySteamAnswer: підробки відхиляються без запиту до Steam / forgeries are refused without asking Steam', async () => {
  let called = false;
  const spy = (async () => {
    called = true;
    return new Response('is_valid:true\n');
  }) as typeof fetch;
  const forged: Record<string, string>[] = [
    { 'openid.op_endpoint': 'https://evil.example/openid/login' },
    { 'openid.return_to': 'https://evil.example/api/steam/callback?lang=uk' },
    { 'openid.claimed_id': 'https://evil.example/openid/id/76561197960287930' },
    { 'openid.identity': 'https://steamcommunity.com/openid/id/76561197960287931' },
    { 'openid.signed': 'signed,op_endpoint,identity,return_to,response_nonce,assoc_handle' },
    { 'openid.response_nonce': '2026-12-15T19:00:00Zold' },
    { 'openid.response_nonce': 'not-a-date' },
    { 'openid.ns': 'http://openid.net/signon/1.1' },
    { 'openid.mode': 'check_authentication' },
  ];
  for (const f of forged) {
    const r = await verifySteamAnswer(answer(f), RETURN, NOW, spy);
    assert.deepEqual(r, { ok: false, reason: 'not-verified' }, JSON.stringify(f));
  }
  assert.equal(called, false);
});

test('verifySteamAnswer: Steam недоступний / Steam unavailable', async () => {
  const down = (async () => {
    throw new Error('network');
  }) as typeof fetch;
  assert.deepEqual(await verifySteamAnswer(answer(), RETURN, NOW, down), { ok: false, reason: 'unavailable' });
});

test('parseOwnedGames: список, прихований профіль, порожня бібліотека / list, private profile, empty library', () => {
  assert.deepEqual(parseOwnedGames({ response: { game_count: 2, games: [{ appid: 292030, name: 'The Witcher 3' }, { appid: 'x' }, { appid: 620 }] } }), {
    ok: true,
    games: [{ id: 292030, n: 'The Witcher 3' }, { id: 620, n: '' }],
  });
  assert.deepEqual(parseOwnedGames({ response: {} }), { ok: false, reason: 'private' });
  assert.deepEqual(parseOwnedGames({ response: { game_count: 0 } }), { ok: false, reason: 'empty' });
  assert.deepEqual(parseOwnedGames(null), { ok: false, reason: 'unavailable' });
});

test('handoffPage: дані не можуть закрити елемент script / data cannot close the script element', () => {
  const page = handoffPage('uk', { v: STEAM_HANDOFF_VERSION, ok: true, games: [{ id: 1, n: '</script><script>alert(1)</script>' }] });
  assert.equal(page.match(/<\/script>/g)?.length, 2);
  assert.ok(page.includes('href="/check/"'));
  const json = page.match(/<script type="application\/json" id="egc-steam">([^<]*)<\/script>/)?.[1];
  assert.ok(json);
  assert.equal(JSON.parse(json).games[0].n, '</script><script>alert(1)</script>');
  assert.equal(embedJson('a&b'), '"a\\u0026b"');
  assert.ok(handoffPage('en', { v: STEAM_HANDOFF_VERSION, ok: false, error: 'private' }).includes('href="/en/check/"'));
});

test('readSteamHandoff: ігри, помилки й пошкоджені записи / games, errors and damaged entries', () => {
  const r = readSteamHandoff(JSON.stringify({ v: 1, ok: true, games: [{ id: 620, n: ' Portal 2 ' }, { id: 620, n: 'dup' }, { id: 70 }, { id: -1 }] }));
  assert.deepEqual(r, {
    ok: true,
    items: [
      { appId: '620', title: 'Portal 2', label: 'Portal 2' },
      { appId: '70', label: '70' },
    ],
  });
  assert.deepEqual(readSteamHandoff('{"v":1,"ok":false,"error":"limit"}'), { ok: false, error: 'limit' });
  assert.deepEqual(readSteamHandoff('{"v":1,"ok":true,"games":[]}'), { ok: false, error: 'empty' });
  assert.equal(readSteamHandoff('{"v":1,"ok":false,"error":"other"}'), undefined);
  assert.equal(readSteamHandoff('{"v":2,"ok":true,"games":[]}'), undefined);
  assert.equal(readSteamHandoff('not json'), undefined);
  assert.equal(readSteamHandoff(null), undefined);
});
