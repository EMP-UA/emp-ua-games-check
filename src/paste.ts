/**
 * UA: Розбір вставленого списку: по рядку — Steam App ID, посилання з `/app/<id>` (крамниця Steam, спільнота, SteamDB
 *     тощо) або назва гри. Порожні рядки пропускаються, повтори зводяться в один запис.
 *     Рядок лише з цифр вважається App ID; назву, що починається з цифр («7 Days to Die»), це не зачіпає.
 *     Рядок, кожна частина якого (через кому, крапку з комою чи пробіл) — App ID або посилання з `/app/<id>`, ділиться
 *     на окремі ігри. Будь-який інший рядок — одна назва: назви ігор самі містять коми й пробіли («Papers, Please»,
 *     «Warhammer 40,000: Dawn of War»), тож їх не ділимо.
 * EN: Parsing a pasted list: one per line — a Steam App ID, a link containing `/app/<id>` (the Steam store, community,
 *     SteamDB etc.) or a game title. Empty lines are skipped, repeats collapse into one entry.
 *     A digits-only line is treated as an App ID; titles that merely start with digits (“7 Days to Die”) are unaffected.
 *     A line whose every part (split by commas, semicolons or spaces) is an App ID or a link containing `/app/<id>` is
 *     split into separate games. Any other line is one title: game titles contain commas and spaces themselves
 *     (“Papers, Please”, “Warhammer 40,000: Dawn of War”), so they are never split.
 */
import { canonicalAppId, type InputItem } from './input.ts';
import { cleanLine, normalizeTitle } from './normalize.ts';

/**
 * UA: Найбільша кількість ігор у вставці: непорожніх рядків, а рядок зі списком App ID — за кількістю його частин.
 * EN: The maximum number of games in a paste: non-empty lines, with a line listing App IDs counted by its parts.
 */
export const PASTE_LINE_LIMIT = 20_000;

/**
 * UA: Найбільша довжина рядка: найдовші назви ігор у Steam значно коротші, а довший рядок — не одна гра.
 * EN: The maximum line length: the longest Steam game titles are far shorter, and a longer line is not a single game.
 */
export const PASTE_LINE_LENGTH_LIMIT = 300;

/** UA: Шлях `/app/<id>` у посиланні. / EN: The `/app/<id>` path in a link. */
const APP_PATH = /\/app\/(\d{1,10})(?=[/?#\s]|$)/i;

/** UA: Роздільники частин рядка зі списком App ID. / EN: Separators of the parts of a line listing App IDs. */
const LIST_SEPARATORS = /[\s,;]+/;

/** UA: App ID з частини: саме число або посилання з `/app/<id>`. / EN: The App ID of a part: the number itself or a link containing `/app/<id>`. */
function appIdOf(part: string): string | undefined {
  return canonicalAppId(APP_PATH.exec(part)?.[1] ?? part);
}

/**
 * UA: Частини рядка, коли кожна з них — App ID чи посилання (таких частин щонайменше дві); інакше — сам рядок.
 * EN: The parts of a line when every one of them is an App ID or a link (at least two such parts); otherwise the line itself.
 */
function splitLine(line: string): string[] {
  if (!LIST_SEPARATORS.test(line)) return [line];
  const parts = line.split(LIST_SEPARATORS).filter(part => part.length > 0);
  return parts.length > 1 && parts.every(part => appIdOf(part) !== undefined) ? parts : [line];
}

export type PasteResult =
  | {
      ok: true;
      items: InputItem[];
      /** UA: Рядки, які не можуть бути грою (задовгі назви чи без жодної літери й цифри). / EN: Lines that cannot be a game (titles that are too long, or without a single letter or digit). */
      skipped: number;
      /** UA: Повтори, зведені в один запис. / EN: Repeats collapsed into one entry. */
      duplicates: number;
    }
  /** UA: `lines` — кількість ігор у вставці (див. PASTE_LINE_LIMIT). / EN: `lines` is the number of games in the paste (see PASTE_LINE_LIMIT). */
  | { ok: false; error: 'too-many-lines'; lines: number; limit: number };

export function parsePaste(text: string): PasteResult {
  const lines = text
    .split(/\r\n|\r|\n/)
    .map(cleanLine)
    .filter(line => line.length > 0)
    .flatMap(splitLine);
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

    const appId = appIdOf(line);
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
