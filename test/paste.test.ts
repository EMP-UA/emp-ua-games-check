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
