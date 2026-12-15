/**
 * UA: Розбір вставленого списку: по рядку — Steam App ID, посилання з `/app/<id>` (крамниця Steam, спільнота, SteamDB
 *     тощо) або назва гри. Порожні рядки пропускаються, повтори зводяться в один запис.
 *     Рядок лише з цифр вважається App ID; назву, що починається з цифр («7 Days to Die»), це не зачіпає.
 * EN: Parsing a pasted list: one per line — a Steam App ID, a link containing `/app/<id>` (the Steam store, community,
 *     SteamDB etc.) or a game title. Empty lines are skipped, repeats collapse into one entry.
 *     A digits-only line is treated as an App ID; titles that merely start with digits (“7 Days to Die”) are unaffected.
 */
import { canonicalAppId, type InputItem } from './input.ts';
import { cleanLine, normalizeTitle } from './normalize.ts';

/** UA: Найбільша кількість непорожніх рядків у вставці. / EN: The maximum number of non-empty lines in a paste. */
export const PASTE_LINE_LIMIT = 20_000;

/**
 * UA: Найбільша довжина рядка: найдовші назви ігор у Steam значно коротші, а довший рядок — не одна гра.
 * EN: The maximum line length: the longest Steam game titles are far shorter, and a longer line is not a single game.
 */
export const PASTE_LINE_LENGTH_LIMIT = 300;

/** UA: Шлях `/app/<id>` у посиланні. / EN: The `/app/<id>` path in a link. */
const APP_PATH = /\/app\/(\d{1,10})(?=[/?#\s]|$)/i;

export type PasteResult =
  | {
      ok: true;
      items: InputItem[];
      /** UA: Рядки, які не можуть бути грою (задовгі чи без жодної літери й цифри). / EN: Lines that cannot be a game (too long or without a single letter or digit). */
      skipped: number;
      /** UA: Повтори, зведені в один запис. / EN: Repeats collapsed into one entry. */
      duplicates: number;
    }
  | { ok: false; error: 'too-many-lines'; lines: number; limit: number };

export function parsePaste(text: string): PasteResult {
  const lines = text.split(/\r\n|\r|\n/).map(cleanLine).filter(line => line.length > 0);
  if (lines.length > PASTE_LINE_LIMIT) {
    return { ok: false, error: 'too-many-lines', lines: lines.length, limit: PASTE_LINE_LIMIT };
  }

  const items: InputItem[] = [];
  const seen = new Set<string>();
  let skipped = 0;
  let duplicates = 0;

  for (const line of lines) {
    if (line.length > PASTE_LINE_LENGTH_LIMIT) {
      skipped++;
      continue;
    }

    const urlId = APP_PATH.exec(line)?.[1];
    const appId = canonicalAppId(urlId ?? line);
    let key: string;
    let item: InputItem;

    if (appId) {
      key = `id:${appId}`;
      item = { appId, label: line };
    } else {
      const norm = normalizeTitle(line);
      if (!norm) {
        skipped++;
        continue;
      }
      key = `t:${norm}`;
      item = { title: line, label: line };
    }

    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    items.push(item);
  }

  return { ok: true, items, skipped, duplicates };
}
