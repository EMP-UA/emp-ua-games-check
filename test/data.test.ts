import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const file = JSON.parse(readFileSync(new URL('../data/steam-ukrainian-games.json', import.meta.url), 'utf8')) as Record<string, unknown>;
const games = file.games as Record<string, unknown>[];
const FIELDS = ['steam_appid', 'name', 'name_ukrainian', 'release_date', 'developers', 'publishers', 'genres', 'ukrainian', 'is_free', 'ukrainian_reviews', 'collected'];

test('the open data file is consistent / файл відкритих даних узгоджений', () => {
  assert.equal(file.source, 'Steam');
  assert.equal(file.count, games.length);
  assert.match(String(file.exported), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Set(games.map(g => g.steam_appid)).size, games.length);
});

test('every game has only the documented fields / кожна гра має лише описані поля', () => {
  const minimum = file.min_ukrainian_reviews as number;
  for (const game of games) {
    assert.ok(Object.keys(game).every(key => FIELDS.includes(key)), JSON.stringify(game));
    assert.ok(Number.isInteger(game.steam_appid) && typeof game.name === 'string' && game.name.length > 0);
    if ('name_ukrainian' in game) {
      assert.match(String(game.name_ukrainian), /[А-ЩЬЮЯҐЄІЇа-щьюяґєії]/);
      assert.doesNotMatch(String(game.name_ukrainian), /[ЁЪЫЭёъыэ]/);
      assert.notEqual(game.name_ukrainian, game.name);
    }
    assert.ok(game.ukrainian === 'audio' || game.ukrainian === 'text');
    assert.equal(typeof game.is_free, 'boolean');
    assert.ok(Number.isInteger(game.ukrainian_reviews) && (game.ukrainian_reviews as number) >= minimum);
    for (const key of ['developers', 'publishers', 'genres']) assert.ok(Array.isArray(game[key]));
  }
});
