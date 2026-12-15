import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePaste, PASTE_LINE_LIMIT, PASTE_LINE_LENGTH_LIMIT } from '../src/paste.ts';

test('App IDs, links and titles are recognised / розпізнаються App ID, посилання й назви', () => {
  const r = parsePaste(
    ['1001', 'https://store.steampowered.com/app/1002/Beta_Run/', 'steamcommunity.com/app/1003', 'https://steamdb.info/app/1004?x=1', 'Epsilon', '7 Days Left'].join('\n'),
  );
  assert.ok(r.ok);
  assert.deepEqual(
    r.items.map(i => [i.appId, i.title]),
    [['1001', undefined], ['1002', undefined], ['1003', undefined], ['1004', undefined], [undefined, 'Epsilon'], [undefined, '7 Days Left']],
  );
});

test('empty lines are skipped, repeats collapse / порожні рядки пропускаються, повтори зводяться', () => {
  const r = parsePaste('\r\n1001\r\n\r\n01001\nhttps://store.steampowered.com/app/1001/\nAlpha Quest\nALPHA QUEST™\n   \n');
  assert.ok(r.ok);
  assert.equal(r.items.length, 2);
  assert.equal(r.duplicates, 3);
  assert.equal(r.skipped, 0);
});

test('lines that cannot be a game are counted as skipped / рядки, що не можуть бути грою, рахуються як пропущені', () => {
  const r = parsePaste(['™', '---', 'x'.repeat(PASTE_LINE_LENGTH_LIMIT + 1), '!!!', 'Alpha'].join('\n'));
  assert.ok(r.ok);
  assert.equal(r.skipped, 4);
  assert.deepEqual(r.items.map(i => i.label), ['Alpha']);
});

test('a link path that is not /app/<digits> stays a title / шлях без /app/<цифри> лишається назвою', () => {
  const r = parsePaste('https://example.com/application/12\nhttps://example.com/app/12abc');
  assert.ok(r.ok);
  assert.ok(r.items.every(i => i.appId === undefined));
});

test('markup in input is kept as plain text / розмітка у вводі лишається звичайним текстом', () => {
  const r = parsePaste('<img src=x onerror=alert(1)>');
  assert.ok(r.ok);
  assert.equal(r.items[0]?.label, '<img src=x onerror=alert(1)>');
});

test('the line limit is enforced without truncation / ліміт рядків діє без обрізання', () => {
  const atLimit = parsePaste(Array.from({ length: PASTE_LINE_LIMIT }, (_, i) => String(i + 1)).join('\n'));
  assert.ok(atLimit.ok);
  assert.equal(atLimit.items.length, PASTE_LINE_LIMIT);

  const over = parsePaste(Array.from({ length: PASTE_LINE_LIMIT + 1 }, (_, i) => String(i + 1)).join('\n'));
  assert.deepEqual(over, { ok: false, error: 'too-many-lines', lines: PASTE_LINE_LIMIT + 1, limit: PASTE_LINE_LIMIT });
});

test('a line listing App IDs or links is split / рядок зі списком App ID чи посилань ділиться', () => {
  const r = parsePaste('1001, 1002;1003 1004\thttps://store.steampowered.com/app/1005/Epsilon/ , 1001');
  assert.ok(r.ok);
  assert.deepEqual(r.items.map(i => i.appId), ['1001', '1002', '1003', '1004', '1005']);
  assert.equal(r.duplicates, 1);
});

test('a title with commas or spaces stays whole / назва з комами чи пробілами лишається цілою', () => {
  const r = parsePaste(['Papers, Please', 'Warhammer 40,000: Dawn of War', '1 2 Switch', '1001 Alpha', '40,000'].join('\n'));
  assert.ok(r.ok);
  assert.deepEqual(
    r.items.map(i => [i.appId, i.title]),
    [[undefined, 'Papers, Please'], [undefined, 'Warhammer 40,000: Dawn of War'], [undefined, '1 2 Switch'], [undefined, '1001 Alpha'], [undefined, '40,000']],
  );
});

test('a long line of App IDs is not cut by the line-length limit, but the game limit applies / довгий рядок App ID не відкидається за довжиною, але ліміт ігор діє', () => {
  const ids = Array.from({ length: 1000 }, (_, i) => String(i + 1));
  const r = parsePaste(ids.join(', '));
  assert.ok(r.ok);
  assert.equal(r.items.length, 1000);
  assert.equal(r.skipped, 0);

  const over = parsePaste(Array.from({ length: PASTE_LINE_LIMIT + 1 }, (_, i) => String(i + 1)).join(' '));
  assert.deepEqual(over, { ok: false, error: 'too-many-lines', lines: PASTE_LINE_LIMIT + 1, limit: PASTE_LINE_LIMIT });
});
