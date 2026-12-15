import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readIndex, IndexFormatError } from '../src/gameIndex.ts';
import { createMatcher, categoryOf } from '../src/match.ts';
import { parsePaste } from '../src/paste.ts';
import { parseLibraryHtml } from '../src/library.ts';
import { SAMPLE_INDEX, makeIndex, makeLibraryHtml, makeWishlistHtml } from './fixtures.ts';

const index = readIndex(SAMPLE_INDEX);
const matcher = createMatcher(index);

function pasted(text: string) {
  const r = parsePaste(text);
  assert.ok(r.ok);
  return matcher.match(r.items);
}

test('the index is read in full / індекс читається повністю', () => {
  assert.equal(index.games.length, 9);
  assert.equal(index.rejected, 0);
  assert.equal(index.built, '2026-01-01');
});

test('categories follow the links level and the pending mark / категорії за рівнем зв\'язків і позначкою', () => {
  const bySlug = new Map(index.games.map(g => [g.slug, categoryOf(g)]));
  assert.equal(bySlug.get('alpha-quest'), 'direct');
  assert.equal(bySlug.get('beta-run'), 'probable');
  assert.equal(bySlug.get('gamma-the-return'), 'none');
  assert.equal(bySlug.get('delta-force-field'), 'pending');
  assert.equal(bySlug.get('epsilon'), 'pending');
});

test('ties found stay visible while data collection continues / виявлені зв\'язки не зникають, поки збір даних триває', () => {
  const r = pasted('1002');
  assert.equal(r.matched[0]?.category, 'probable');
  assert.equal(r.matched[0]?.game.pending, true);
});

test('an App ID match comes first / спершу збіг за App ID', () => {
  const r = pasted('1001\n1003\n1005\n424242');
  assert.deepEqual(r.matched.map(m => [m.game.slug, m.byTitle]), [['alpha-quest', false], ['gamma-the-return', false], ['epsilon', false]]);
  assert.deepEqual(r.counts, { direct: 1, probable: 0, pending: 1, none: 1 });
  assert.deepEqual(r.notFound.map(i => i.label), ['424242']);
});

test('a pasted title matches either language / вставлена назва збігається з будь-якою мовою', () => {
  const r = pasted('alpha quest\nZeta Legend\nзета легенда');
  assert.deepEqual(r.matched.map(m => [m.game.slug, m.byTitle]), [['alpha-quest', true], ['zeta-legend', true]]);
  assert.equal(r.notFound.length, 0);
});

test('a title shared by several games returns all of them / назва кількох ігор повертає всі', () => {
  const r = pasted('Theta Classic');
  assert.deepEqual(r.matched.map(m => m.game.slug), ['theta-classic-2004', 'theta-classic-2017']);
  assert.ok(r.matched.every(m => m.byTitle));
});

test('an App ID match wins over a title match of the same game / збіг за App ID переважає збіг за назвою', () => {
  const r = pasted('Alpha Quest\n1001');
  assert.deepEqual(r.matched.map(m => [m.game.slug, m.byTitle]), [['alpha-quest', false]]);
});

test('a library game is never matched by title to a game with another App ID / гра бібліотеки не зіставляється за назвою з грою з іншим App ID', () => {
  const lib = parseLibraryHtml(
    makeLibraryHtml([
      { appid: 7777, name: 'Theta Classic' },
      { appid: 7778, name: 'Alpha Quest' },
      { appid: 7779, name: 'Eta Online' },
      { appid: 1006, name: 'Renamed in Steam' },
    ]),
  );
  assert.ok(lib.ok);
  const r = matcher.match(lib.items);
  assert.deepEqual(r.matched.map(m => [m.game.slug, m.byTitle]), [['zeta-legend', false], ['eta-online', true]]);
  assert.deepEqual(r.notFound.map(i => i.appId), ['7777', '7778']);
});

test('a wishlist is matched by App ID / список бажаного зіставляється за App ID', () => {
  const lib = parseLibraryHtml(makeWishlistHtml([{ appid: 1002, name: 'Beta Run' }, { appid: 1008, name: '' }, { appid: 8888, name: '' }], 1));
  assert.ok(lib.ok);
  const r = matcher.match(lib.items);
  assert.deepEqual(r.matched.map(m => [m.game.slug, m.byTitle]), [['beta-run', false], ['theta-classic-2004', false]]);
  assert.deepEqual(r.notFound.map(i => i.label), ['App ID 8888']);
});

test('unknown titles are listed as not found / невідомі назви потрапляють до «немає в базі»', () => {
  const r = pasted('Alpha Quest 2\nAlph Quest');
  assert.equal(r.matched.length, 0);
  assert.deepEqual(r.notFound.map(i => i.label), ['Alpha Quest 2', 'Alph Quest']);
});

test('a malformed index is refused / неправильний індекс відхиляється', () => {
  assert.throws(() => readIndex(null), IndexFormatError);
  assert.throws(() => readIndex({ ...SAMPLE_INDEX, v: 2 }), IndexFormatError);
  assert.throws(() => readIndex({ ...SAMPLE_INDEX, built: 'yesterday' }), IndexFormatError);
  assert.throws(() => readIndex({ ...SAMPLE_INDEX, games: {} }), IndexFormatError);
});

test('malformed entries are rejected and counted / неправильні записи відкидаються й рахуються', () => {
  const r = readIndex(
    makeIndex([
      { t: 'Good', q: 'good', id: '1', l: 'none' },
      { t: 'Bad level', q: 'bad-level', l: 'maybe' },
      { t: 'Bad slug', q: 'Bad Slug' },
      { t: 'Bad id', q: 'bad-id', id: '12a' },
      { t: '', q: 'empty-title' },
      { t: 'Duplicate', q: 'good' },
      { t: 'Bad pending', q: 'bad-pending', u: 2 as 1 },
    ]),
  );
  assert.deepEqual(r.games.map(g => g.slug), ['good']);
  assert.equal(r.rejected, 6);
});
