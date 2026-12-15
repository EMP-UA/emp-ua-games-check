/**
 * UA: Нормалізація назви гри для точного порівняння. Назва зводиться до малих літер і цифр, розділених одним пробілом:
 *     знаки ™ ® © і апострофи прибираються, решта розділових знаків і пробілів стає одним пробілом.
 *     Так «STAR WARS™ Jedi Knight: Jedi Academy™» і «Star Wars Jedi Knight Jedi Academy» дають той самий ключ,
 *     а різні назви не зводяться одна до одної: нечіткого пошуку немає.
 * EN: Game-title normalisation for exact comparison. A title is reduced to lowercase letters and digits separated by
 *     single spaces: the ™ ® © signs and apostrophes are removed, any other punctuation and whitespace becomes one space.
 *     So “STAR WARS™ Jedi Knight: Jedi Academy™” and “Star Wars Jedi Knight Jedi Academy” give the same key, while
 *     different titles never collapse into each other: there is no fuzzy matching.
 */

/** UA: Знаки торговельних марок. / EN: Trademark signs. */
const TRADEMARKS = /[™®©℠]/g;

/**
 * UA: Апострофи всіх видів, зокрема український ʼ (U+02BC), який Unicode вважає літерою: інакше «Kane's» і «Kaneʼs»
 *     дали б різні ключі.
 * EN: Apostrophes of every kind, including the Ukrainian ʼ (U+02BC), which Unicode treats as a letter: otherwise
 *     “Kane's” and “Kaneʼs” would give different keys.
 */
const APOSTROPHES = /['ʼ’‘`´]/g;

/** UA: Невидимі символи (нульової ширини, BOM, м'який перенос). / EN: Invisible characters (zero-width, BOM, soft hyphen). */
const INVISIBLE = /[​-‍⁠﻿­]/g;

/**
 * UA: Ключ назви для порівняння; порожній рядок — у назві немає жодної літери чи цифри.
 * EN: The title key for comparison; an empty string means the title has no letter or digit at all.
 */
export function normalizeTitle(title: string): string {
  return title
    .replace(TRADEMARKS, '')
    .replace(INVISIBLE, '')
    .normalize('NFKC')
    .replace(APOSTROPHES, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** UA: Прибирає невидимі символи й крайні пробіли з рядка вводу. / EN: Strips invisible characters and outer whitespace from an input line. */
export function cleanLine(line: string): string {
  return line.replace(INVISIBLE, '').trim();
}
