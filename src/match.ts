/**
 * UA: Зіставлення списку користувача з індексом бази.
 *     1. Точний збіг за Steam App ID.
 *     2. Збіг за нормалізованою назвою (українська й англійська назви з індексу; див. normalize.ts):
 *        - для рядка без App ID (вставлена назва) — серед усіх ігор бази;
 *        - для гри з App ID, якого в базі немає (файл бібліотеки), — лише серед ігор бази без App ID (ігри на інших
 *          платформах). Гра бази з власним App ID за назвою не зіставляється: однакову назву мають різні ігри
 *          (оригінал і рімейк з окремими App ID), і такий збіг був би хибним.
 *     Збіг за назвою позначається `byTitle`; якщо назві відповідає кілька ігор бази, повертаються всі.
 *     Нечіткого пошуку немає.
 * EN: Matching the user's list against the database index.
 *     1. An exact Steam App ID match.
 *     2. A match by normalised title (the index's Ukrainian and English titles; see normalize.ts):
 *        - for a line without an App ID (a pasted title) — among all database games;
 *        - for a game whose App ID is not in the database (library file) — only among database games without an
 *          App ID (games on other platforms). A database game with its own App ID is never matched by title:
 *          different games share a title (an original and a remake with separate App IDs), and such a match would be
 *          false.
 *     A title match is flagged `byTitle`; when a title matches several database games, all of them are returned.
 *     There is no fuzzy matching.
 */
import type { GameIndex, IndexGame } from './gameIndex.ts';
import type { InputItem } from './input.ts';
import { normalizeTitle } from './normalize.ts';

/**
 * UA: Категорія виводу:
 *     `direct` / `probable` — прямі чи ймовірні зв'язки (гра може мати й позначку «збір даних триває»);
 *     `pending` — збір даних триває: оцінку не завершено, або зв'язків поки не виявлено, але дані ще збираються
 *                 («не виявлено» без завершеного збору даних не показується);
 *     `none` — зв'язків не виявлено.
 * EN: The output category:
 *     `direct` / `probable` — direct or probable ties (the game may also carry the “data collection in progress” mark);
 *     `pending` — data collection in progress: the assessment is not finished, or no ties are found yet but data are
 *                 still being collected (“none found” is never shown while data collection is unfinished);
 *     `none` — no ties found.
 */
export type Category = 'direct' | 'probable' | 'pending' | 'none';

export const CATEGORIES: readonly Category[] = ['direct', 'probable', 'pending', 'none'];

export function categoryOf(game: IndexGame): Category {
  if (game.links === 'direct') return 'direct';
  if (game.links === 'probable') return 'probable';
  if (game.links === 'none' && !game.pending) return 'none';
  return 'pending';
}

/** UA: Гра бази, знайдена у списку користувача. / EN: A database game found in the user's list. */
export interface MatchedGame {
  game: IndexGame;
  category: Category;
  /** UA: Знайдено лише за назвою (жоден рядок не дав збігу за App ID). / EN: Found by title only (no line matched it by App ID). */
  byTitle: boolean;
}

export interface MatchResult {
  /** UA: Знайдені ігри бази, кожна один раз, у порядку індексу. / EN: The database games found, each once, in index order. */
  matched: MatchedGame[];
  /** UA: Ігри зі списку, яких немає в базі. / EN: Games from the list that are not in the database. */
  notFound: InputItem[];
  counts: Record<Category, number>;
}

export interface Matcher {
  match(items: readonly InputItem[]): MatchResult;
}

/** UA: Додає гру до списку за ключем. / EN: Adds a game to the list under a key. */
function addTo(map: Map<string, IndexGame[]>, key: string, game: IndexGame): void {
  if (!key) return;
  const list = map.get(key);
  if (!list) map.set(key, [game]);
  else if (!list.includes(game)) list.push(game);
}

/** UA: Готує пошукові таблиці індексу; одна таблиця обслуговує будь-яку кількість звірок. / EN: Prepares the index lookup tables; one matcher serves any number of checks. */
export function createMatcher(index: GameIndex): Matcher {
  const byAppId = new Map<string, IndexGame>();
  const byTitle = new Map<string, IndexGame[]>();
  const byTitleNoAppId = new Map<string, IndexGame[]>();
  const order = new Map<IndexGame, number>();

  index.games.forEach((game, i) => {
    order.set(game, i);
    if (game.appId) byAppId.set(game.appId, game);
    for (const title of [game.title, game.titleEn]) {
      if (!title) continue;
      const key = normalizeTitle(title);
      addTo(byTitle, key, game);
      if (!game.appId) addTo(byTitleNoAppId, key, game);
    }
  });

  return {
    match(items) {
      // UA: Для кожної знайденої гри — чи був збіг за App ID. / EN: For each game found — whether it was matched by App ID.
      const found = new Map<IndexGame, boolean>();
      const notFound: InputItem[] = [];

      for (const item of items) {
        const idGame = item.appId ? byAppId.get(item.appId) : undefined;
        if (idGame) {
          found.set(idGame, true);
          continue;
        }

        const key = item.title ? normalizeTitle(item.title) : '';
        const titleGames = key ? (item.appId ? byTitleNoAppId : byTitle).get(key) : undefined;
        if (titleGames) {
          for (const game of titleGames) if (!found.has(game)) found.set(game, false);
          continue;
        }

        notFound.push(item);
      }

      const counts: Record<Category, number> = { direct: 0, probable: 0, pending: 0, none: 0 };
      const matched = [...found.entries()]
        .sort(([a], [b]) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
        .map(([game, byId]): MatchedGame => {
          const category = categoryOf(game);
          counts[category]++;
          return { game, category, byTitle: !byId };
        });

      return { matched, notFound, counts };
    },
  };
}
