import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readCatalog, createCatalogMatcher, catalogCategoryOf, CatalogFormatError } from '../src/catalog.ts';
import { readIndex } from '../src/gameIndex.ts';
import { createMatcher } from '../src/match.ts';
import { parsePaste } from '../src/paste.ts';
import { parseLibraryHtml } from '../src/library.ts';
import { SAMPLE_INDEX, SAMPLE_CATALOG, makeCatalog, makeLibraryHtml } from './fixtures.ts';

const matcher = createMatcher(readIndex(SAMPLE_INDEX));
const catalog = readCatalog(SAMPLE_CATALOG);
const catalogMatcher = createCatalogMatcher(catalog);

/** UA: Повна перевірка: спершу база, потім каталог для ігор поза базою. / EN: The full check: the database first, then the catalogue for games outside it. */
function wider(text: string) {
  const r = parsePaste(text);
  assert.ok(r.ok);
  return catalogMatcher.match(matcher.match(r.items).notFound);
}

test('the catalogue is read in full / каталог читається повністю', () => {
  assert.equal(catalog.games.length, 5);
  assert.equal(catalog.rejected, 0);
  assert.equal(catalog.updated, '2026-01-01');
  const kappa = catalog.games.find(g => g.appId === '2002');
  assert.deepEqual(kappa?.developers, [{ name: 'Kappa Indie' }]);
  assert.deepEqual(kappa?.publishers, [{ name: 'Sigma Games', links: 'probable', filter: { key: 'pub', value: 'Sigma Games' } }]);
});

test('games outside the database are matched by App ID / ігри поза базою зіставляються за App ID', () => {
  const r = wider('2001\n2003\n1001\n9999');
  assert.deepEqual(r.matched.map(m => [m.game.appId, m.byTitle]), [['2001', false], ['2003', false]]);
  assert.deepEqual(r.counts, { direct: 1, probable: 0, pending: 1, none: 0, new: 0 });
  assert.deepEqual(r.notFound.map(i => i.label), ['9999']);
});

test('no ties found only when every company is researched / «не виявлено» лише тоді, коли досліджено всі компанії', () => {
  const r = wider('2001\n2002\n2003\n2010');
  assert.deepEqual(r.matched.map(m => [m.game.appId, m.category]), [['2001', 'direct'], ['2002', 'probable'], ['2003', 'pending'], ['2010', 'none']]);
  assert.deepEqual(r.counts, { direct: 1, probable: 1, pending: 1, none: 1, new: 0 });
  const lambda = { name: 'Lambda Pub', links: 'none' as const };
  const base = { appId: '1', title: 'Rho', links: 'none' as const };
  assert.equal(catalogCategoryOf({ ...base, developers: [lambda], publishers: [lambda] }), 'none');
  assert.equal(catalogCategoryOf({ ...base, developers: [lambda], publishers: [] }), 'pending');
  assert.equal(catalogCategoryOf({ ...base, developers: [], publishers: [lambda] }), 'pending');
  assert.equal(catalogCategoryOf({ ...base, developers: [lambda, { name: 'Kappa Indie' }], publishers: [lambda] }), 'pending');
});

test('a game with official Ukrainian and no level is not analysed / гра з офіційною українською без рівня — не проаналізовано', () => {
  const own = createCatalogMatcher(readCatalog(makeCatalog([{ n: 'Kappa Indie' }], [{ id: '3001', t: 'Kappa Garden', d: [0], p: [0] }])));
  const parsed = parsePaste('3001');
  assert.ok(parsed.ok);
  const r = own.match(matcher.match(parsed.items).notFound);
  assert.deepEqual(r.matched.map(m => [m.game.title, m.game.links, m.category]), [['Kappa Garden', undefined, 'new']]);
  assert.deepEqual(r.counts, { direct: 0, probable: 0, pending: 0, none: 0, new: 1 });
  assert.equal(r.notFound.length, 0);
});

test('a catalogue game is found by its Ukrainian title too / гра каталогу знаходиться й за українською назвою', () => {
  const read = readCatalog(makeCatalog([{ n: 'Kappa Indie' }], [
    { id: '3001', t: 'Kappa Garden', n: 'Сад Каппи', d: [0], p: [0] },
    { id: '3002', t: 'Rho', n: 5, d: [0], p: [0] },
  ]));
  assert.equal(read.games[0].titleUk, 'Сад Каппи');
  assert.equal(read.rejected, 1);
  const parsed = parsePaste('сад каппи\nKappa Garden');
  assert.ok(parsed.ok);
  const r = createCatalogMatcher(read).match(matcher.match(parsed.items).notFound);
  assert.deepEqual(r.matched.map(m => [m.game.appId, m.byTitle]), [['3001', true]]);
  assert.equal(r.notFound.length, 0);
});

test('a pasted title outside the database matches the catalogue / вставлена назва поза базою збігається з каталогом', () => {
  const r = wider('omega strike\nKappa Tales™');
  assert.deepEqual(r.matched.map(m => [m.game.appId, m.byTitle]), [['2001', true], ['2002', true]]);
  assert.equal(r.notFound.length, 0);
});

test('a database match takes precedence over the catalogue / збіг із базою має перевагу над каталогом', () => {
  const r = wider('Theta Classic');
  assert.equal(r.matched.length, 0);
  assert.equal(r.notFound.length, 0);
});

test('a library game is matched to the catalogue by App ID only / гра бібліотеки зіставляється з каталогом лише за App ID', () => {
  const lib = parseLibraryHtml(
    makeLibraryHtml([
      { appid: 2002, name: 'Kappa Tales' },
      { appid: 7001, name: 'Omega Strike' },
    ]),
  );
  assert.ok(lib.ok);
  const r = catalogMatcher.match(matcher.match(lib.items).notFound);
  assert.deepEqual(r.matched.map(m => m.game.appId), ['2002']);
  assert.deepEqual(r.notFound.map(i => i.appId), ['7001']);
});

test('a malformed catalogue is refused / неправильний каталог відхиляється', () => {
  assert.throws(() => readCatalog(null), CatalogFormatError);
  assert.throws(() => readCatalog({ ...SAMPLE_CATALOG, v: 1 }), CatalogFormatError);
  assert.throws(() => readCatalog({ ...SAMPLE_CATALOG, v: 3 }), CatalogFormatError);
  assert.throws(() => readCatalog({ ...SAMPLE_CATALOG, updated: 'today' }), CatalogFormatError);
  assert.throws(() => readCatalog({ ...SAMPLE_CATALOG, c: {} }), CatalogFormatError);
  assert.throws(() => readCatalog({ ...SAMPLE_CATALOG, games: {} }), CatalogFormatError);
});

test('a company filter may name a company record with its subsidiaries / фільтр компанії може вказувати запис компанії з дочірніми', () => {
  const r = readCatalog(
    makeCatalog(
      [{ n: 'Mu Holding, Inc.', l: 'direct', f: 'co=mu-holding' }, { n: 'Bad id', l: 'direct', f: 'co=Mu Holding' }, { n: 'Empty id', f: 'co=' }],
      [
        { id: '1', t: 'Mu Quest', l: 'direct', d: [0], p: [0] },
        { id: '2', t: 'Bad id game', l: 'direct', d: [1], p: [] },
        { id: '3', t: 'Empty id game', l: 'none', d: [2], p: [] },
      ],
    ),
  );
  assert.deepEqual(r.games.map(g => g.appId), ['1']);
  assert.deepEqual(r.games[0].developers, [{ name: 'Mu Holding, Inc.', links: 'direct', filter: { key: 'co', value: 'mu-holding' } }]);
  assert.equal(r.rejected, 2 + 2);
});

test('a game raised by its company owner names that company / гра, піднята через власника компанії, називає цю компанію', () => {
  const r = readCatalog(
    makeCatalog(
      [{ n: 'Nu Studio', l: 'probable' }, { n: 'Xi Pub', l: 'none' }],
      [
        { id: '1', t: 'Nu Raised', l: 'direct', d: [0], p: [1], o: 0 },
        { id: '2', t: 'Not direct', l: 'probable', d: [0], p: [1], o: 0 },
        { id: '3', t: 'Foreign company', l: 'direct', d: [1], p: [1], o: 0 },
        { id: '4', t: 'Bad index', l: 'direct', d: [0], p: [1], o: 7 },
      ],
    ),
  );
  assert.deepEqual(r.games.map(g => g.appId), ['1']);
  assert.deepEqual(r.games[0].ownerRaised, { name: 'Nu Studio', links: 'probable' });
  assert.equal(r.rejected, 3);
});

test('malformed catalogue entries are rejected and counted / неправильні записи каталогу відкидаються й рахуються', () => {
  const r = readCatalog(
    makeCatalog(
      [{ n: 'Good', l: 'direct', f: 'dev=Good' }, { n: 'Bad level', l: 'maybe' }, { n: 'Bad filter', f: 'game=x' }, { n: '' }],
      [
        { id: '1', t: 'Good game', l: 'direct', d: [0], p: [0] },
        { id: '2', t: 'Bad company', l: 'direct', d: [1], p: [0] },
        { id: '3', t: 'Missing company', l: 'direct', d: [9], p: [] },
        { id: '4', t: 'No companies', l: 'none', d: [], p: [] },
        { id: '5x', t: 'Bad id', l: 'none', d: [0], p: [] },
        { id: '6', t: 'Bad level', l: 'unknown', d: [0], p: [] },
        { id: '1', t: 'Duplicate', l: 'none', d: [0], p: [] },
      ],
    ),
  );
  assert.deepEqual(r.games.map(g => g.appId), ['1']);
  assert.equal(r.rejected, 3 + 6);
});
