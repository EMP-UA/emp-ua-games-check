import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTitle } from '../src/normalize.ts';

test('trademark signs, case and punctuation are ignored / знаки ТМ, регістр і пунктуація не враховуються', () => {
  assert.equal(normalizeTitle('ALPHA™ Quest: Chapter II®'), 'alpha quest chapter ii');
  assert.equal(normalizeTitle('  alpha   quest -- chapter ii  '), 'alpha quest chapter ii');
  assert.equal(normalizeTitle('Alpha Quest – Chapter II'), normalizeTitle('Alpha Quest - Chapter II'));
});

test('apostrophe variants give one key / різні апострофи дають один ключ', () => {
  const key = normalizeTitle("Hero's Path");
  assert.equal(normalizeTitle('Hero’s Path'), key);
  assert.equal(normalizeTitle('Heroʼs Path'), key);
  assert.equal(normalizeTitle('Зв\'язок'), normalizeTitle('Звʼязок'));
});

test('invisible characters and full-width forms are normalised / невидимі символи й повноширинні форми', () => {
  assert.equal(normalizeTitle('Alpha​Quest'), 'alphaquest');
  assert.equal(normalizeTitle('﻿Alpha Quest'), 'alpha quest');
  assert.equal(normalizeTitle('ＡＢＣ　１２'), 'abc 12');
});

test('different titles stay different / різні назви лишаються різними', () => {
  assert.notEqual(normalizeTitle('Alpha Quest'), normalizeTitle('Alpha Quest 2'));
  assert.notEqual(normalizeTitle('Café'), normalizeTitle('Cafe'));
  assert.equal(normalizeTitle('™ — ®'), '');
});
