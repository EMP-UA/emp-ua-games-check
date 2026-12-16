import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLibraryHtml } from '../src/library.ts';
import { makeLibraryHtml, makeWishlistHtml } from './fixtures.ts';

test('the OwnedGames list is read: App ID and name only / читається список OwnedGames: лише App ID і назва', () => {
  const r = parseLibraryHtml(makeLibraryHtml([{ appid: 1001, name: 'Alpha Quest™' }, { appid: 2002, name: 'Unknown Game' }]));
  assert.ok(r.ok);
  assert.equal(r.source, 'library');
  assert.deepEqual(r.items, [
    { appId: '1001', title: 'Alpha Quest™', label: 'Alpha Quest™' },
    { appId: '2002', title: 'Unknown Game', label: 'Unknown Game' },
  ]);
});

test('other queries are ignored / інші запити не враховуються', () => {
  const r = parseLibraryHtml(makeLibraryHtml([{ appid: 1001, name: 'Alpha' }]));
  assert.ok(r.ok);
  assert.ok(!r.items.some(i => i.appId === '9999' || i.appId === '5555'));
});

test('malformed and repeated records are skipped / неправильні й повторні записи пропускаються', () => {
  const r = parseLibraryHtml(
    makeLibraryHtml([
      { appid: 1001, name: 'Alpha' },
      { appid: 1001, name: 'Alpha again' },
      { appid: '1002', name: 'String id' },
      { appid: -5, name: 'Negative' },
      { appid: 1.5, name: 'Fraction' },
      { appid: null, name: 'Null' },
      { appid: 1003 },
      { appid: 1004, name: { nested: true } },
    ]),
  );
  assert.ok(r.ok);
  assert.deepEqual(
    r.items.map(i => [i.appId, i.label]),
    [['1001', 'Alpha'], ['1002', 'String id'], ['1003', 'App ID 1003'], ['1004', 'App ID 1004']],
  );
});

test('a page without the data element / сторінка без елемента з даними', () => {
  assert.deepEqual(parseLibraryHtml('<html><body><div>Saved as complete</div></body></html>'), { ok: false, error: 'no-page-data' });
  assert.deepEqual(parseLibraryHtml(''), { ok: false, error: 'no-page-data' });
});

test('broken page data / пошкоджені дані сторінки', () => {
  const html = '<script type="application/json" id="valve-ssr-data">{"renderContext":</script>';
  assert.deepEqual(parseLibraryHtml(html), { ok: false, error: 'bad-page-data' });
  const html2 = '<script type="application/json" id="valve-ssr-data">{"renderContext":{"queryData":"{broken"}}</script>';
  assert.deepEqual(parseLibraryHtml(html2), { ok: false, error: 'bad-page-data' });
});

test('a changed format without OwnedGames / змінений формат без OwnedGames', () => {
  const html = makeLibraryHtml([], [{ queryKey: ['SomethingElse'], state: { data: [{ appid: 1001, name: 'Alpha' }] } }]);
  assert.deepEqual(parseLibraryHtml(html), { ok: false, error: 'no-game-list' });
  const html2 = '<script type="application/json" id="valve-ssr-data">{"route":"/"}</script>';
  assert.deepEqual(parseLibraryHtml(html2), { ok: false, error: 'no-game-list' });
});

test('an empty game list / порожній список ігор', () => {
  assert.deepEqual(parseLibraryHtml(makeLibraryHtml([])), { ok: false, error: 'empty-game-list' });
  assert.deepEqual(parseLibraryHtml(makeWishlistHtml([], 0)), { ok: false, error: 'empty-game-list' });
});

test('the wishlist is read in full, titles where the page has them / список бажаного читається повністю, назви — де вони є', () => {
  const games = Array.from({ length: 12000 }, (_, i) => ({ appid: 200000 + i, name: `Wished Game ${i}` }));
  const r = parseLibraryHtml(makeWishlistHtml(games, 3));
  assert.ok(r.ok);
  assert.equal(r.source, 'wishlist');
  assert.equal(r.items.length, 12000);
  assert.deepEqual(r.items.slice(0, 4), [
    { appId: '200000', title: 'Wished Game 0', label: 'Wished Game 0' },
    { appId: '200001', title: 'Wished Game 1', label: 'Wished Game 1' },
    { appId: '200002', title: 'Wished Game 2', label: 'Wished Game 2' },
    { appId: '200003', label: 'App ID 200003' },
  ]);
});

test('a large library is parsed in full / велика бібліотека розбирається повністю', () => {
  const games = Array.from({ length: 6000 }, (_, i) => ({ appid: 100000 + i, name: `Generated Game ${i}` }));
  const r = parseLibraryHtml(makeLibraryHtml(games));
  assert.ok(r.ok);
  assert.equal(r.items.length, 6000);
});

test('a crafted file with many unclosed tags is parsed in linear time / спеціально зібраний файл із багатьма незакритими тегами розбирається за лінійний час', () => {
  const html = ('<script ' + 'a '.repeat(500)).repeat(10_000) + 'valve-ssr-data '.repeat(10_000);
  const t = performance.now();
  assert.deepEqual(parseLibraryHtml(html), { ok: false, error: 'no-page-data' });
  assert.ok(performance.now() - t < 2000, `${Math.round(performance.now() - t)} ms`);
});
