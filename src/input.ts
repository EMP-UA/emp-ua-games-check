/**
 * UA: Список ігор користувача — спільний формат для вставки й файлу бібліотеки.
 * EN: The user's game list — a common format for the paste and the library file.
 */

/**
 * UA: Одна гра зі списку користувача. Є App ID, назва або обидва (файл бібліотеки дає обидва).
 *     `label` — те, як гра показується в списку «Немає в базі»: назва, а за її відсутності — рядок вводу чи App ID.
 * EN: One game from the user's list. It has an App ID, a title or both (the library file gives both).
 *     `label` is how the game appears in the “Not in the database” list: the title, or else the input line or App ID.
 */
export interface InputItem {
  appId?: string;
  title?: string;
  label: string;
}

/** UA: Steam App ID — ціле додатне число до 10 цифр. / EN: A Steam App ID is a positive integer of up to 10 digits. */
const APP_ID = /^\d{1,10}$/;

/**
 * UA: Зводить App ID до канонічного вигляду (без провідних нулів); `undefined` — значення не є App ID.
 * EN: Brings an App ID to its canonical form (no leading zeros); `undefined` means the value is not an App ID.
 */
export function canonicalAppId(value: string | number): string | undefined {
  const s = typeof value === 'number' ? (Number.isSafeInteger(value) ? String(value) : '') : value;
  if (!APP_ID.test(s)) return undefined;
  const n = Number.parseInt(s, 10);
  return n > 0 ? String(n) : undefined;
}
