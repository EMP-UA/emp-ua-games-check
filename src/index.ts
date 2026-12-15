/**
 * UA: Публічний інтерфейс пакета: розбір вводу (вставка, файл бібліотеки), читання індексу бази й зіставлення.
 * EN: The package's public interface: input parsing (paste, library file), reading the database index, and matching.
 */
export { normalizeTitle } from './normalize.ts';
export { canonicalAppId, type InputItem } from './input.ts';
export { parsePaste, PASTE_LINE_LIMIT, PASTE_LINE_LENGTH_LIMIT, type PasteResult } from './paste.ts';
export {
  parseLibraryHtml,
  LIBRARY_FILE_SIZE_LIMIT,
  type LibraryError,
  type LibraryResult,
  type LibrarySource,
} from './library.ts';
export {
  readIndex,
  IndexFormatError,
  INDEX_FORMAT_VERSION,
  type GameIndex,
  type IndexGame,
  type LinksLevel,
} from './gameIndex.ts';
export {
  createMatcher,
  categoryOf,
  CATEGORIES,
  type Category,
  type MatchedGame,
  type MatchResult,
  type Matcher,
} from './match.ts';
