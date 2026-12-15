/**
 * UA: Інтерфейс перевірки в браузері: форма вставки, вибір файлу бібліотеки й виведення результату.
 *     `mountCheck` будує інтерфейс усередині переданого елемента; вигляд задає сторінка сайту (класи `egc-*`).
 *     Безпека й приватність:
 *     - єдиний мережевий запит — завантаження індексу бази з адреси `indexUrl` (того самого сайту);
 *     - список користувача й файл обробляються лише в пам'яті сторінки й нікуди не надсилаються;
 *     - нічого не зберігається (ні localStorage, ні cookies);
 *     - будь-який текст (ввід, назви з файлу, дані індексу) виводиться лише через `textContent`, ніколи як HTML;
 *     - зовнішніх посилань у результаті немає: назва гри веде лише на її картку в таблиці бази.
 * EN: The in-browser check interface: the paste form, the library file picker and the result output.
 *     `mountCheck` builds the interface inside the given element; the site page provides the look (`egc-*` classes).
 *     Security and privacy:
 *     - the only network request is loading the database index from `indexUrl` (on the same site);
 *     - the user's list and file are processed in page memory only and sent nowhere;
 *     - nothing is stored (no localStorage, no cookies);
 *     - all text (input, titles from the file, index data) is rendered through `textContent` only, never as HTML;
 *     - the result holds no external links: a game title leads only to its card in the database table.
 */
import { readIndex } from './gameIndex.ts';
import type { IndexGame } from './gameIndex.ts';
import type { InputItem } from './input.ts';
import { LIBRARY_FILE_SIZE_LIMIT, parseLibraryHtml } from './library.ts';
import { CATEGORIES, createMatcher } from './match.ts';
import type { Category, MatchedGame, MatchResult, Matcher } from './match.ts';
import { parsePaste, PASTE_LINE_LIMIT } from './paste.ts';
import { checkStrings } from './strings.ts';
import type { CheckStrings, Lang } from './strings.ts';

export type { Lang } from './strings.ts';

export interface CheckOptions {
  /** UA: Мова інтерфейсу. / EN: The interface language. */
  lang: Lang;
  /** UA: Адреса індексу бази на тому самому сайті (напр. `/check-index.json`). / EN: The database index address on the same site (e.g. `/check-index.json`). */
  indexUrl: string;
  /** UA: Адреса таблиці бази мовою сторінки (`/` чи `/en/`); до неї додається `?game=<slug>`. / EN: The database table address in the page language (`/` or `/en/`); `?game=<slug>` is appended to it. */
  tableUrl: string;
  /**
   * UA: Викликається після кожного виведення результату й після згортання чи розгортання його блоку — напр., щоб
   *     сторінка перерахувала свою навігацію. Рядки результату мають клас `egc-row` і атрибут `data-sort` (назва,
   *     за якою впорядковано блок); блоки — клас `egc-block`.
   * EN: Called after every result output and after a result block is collapsed or expanded — e.g. so the page can
   *     recompute its navigation. Result rows have the `egc-row` class and the `data-sort` attribute (the title the
   *     block is ordered by); blocks have the `egc-block` class.
   */
  onRender?: () => void;
}

type Child = Node | string | null | undefined | false;

/**
 * UA: Створює елемент; рядкові нащадки стають текстовими вузлами, тож розмітка в даних не виконується.
 * EN: Creates an element; string children become text nodes, so markup in the data is never executed.
 */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: { className?: string; title?: string; attrs?: Record<string, string> } = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.className) node.className = props.className;
  if (props.title) node.title = props.title;
  for (const [name, value] of Object.entries(props.attrs ?? {})) node.setAttribute(name, value);
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

/** UA: Дає браузерові намалювати повідомлення про стан перед важкою роботою. / EN: Lets the browser paint a status message before heavy work. */
function nextFrame(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

export function mountCheck(root: HTMLElement, options: CheckOptions): void {
  const T: CheckStrings = checkStrings(options.lang);
  const numberFormat = new Intl.NumberFormat(T.locale);
  const num = (n: number) => numberFormat.format(n);
  const collator = new Intl.Collator(T.locale, { sensitivity: 'base', numeric: true });
  const limitMb = num(Math.round(LIBRARY_FILE_SIZE_LIMIT / (1024 * 1024)));
  const uid = `egc-${Math.random().toString(36).slice(2, 8)}`;

  let matcher: Matcher | undefined;
  let busy = false;

  // --- UA: Розмітка інструмента. / EN: The tool markup. ---
  const indexInfo = el('p', { className: 'egc-index-info' }, T.indexLoading);

  const textarea = el('textarea', {
    className: 'egc-textarea',
    attrs: { id: `${uid}-paste`, rows: '10', spellcheck: 'false', autocomplete: 'off', placeholder: T.pastePlaceholder },
  });
  const checkButton = el('button', { className: 'egc-button egc-primary', attrs: { type: 'button' } }, T.check);
  const clearButton = el('button', { className: 'egc-button', attrs: { type: 'button' } }, T.clear);
  const pastePanel = el(
    'section',
    { className: 'egc-panel' },
    el('h2', { className: 'egc-panel-title' }, T.pasteHeading),
    el('p', { className: 'egc-hint' }, T.pasteHint(num(PASTE_LINE_LIMIT))),
    el('label', { className: 'egc-label', attrs: { for: textarea.id } }, T.pasteLabel),
    textarea,
    el('div', { className: 'egc-actions' }, checkButton, clearButton),
  );

  const fileInput = el('input', {
    className: 'egc-file',
    attrs: { id: `${uid}-file`, type: 'file', accept: '.html,.htm,text/html' },
  });
  const filePanel = el(
    'section',
    { className: 'egc-panel' },
    el('h2', { className: 'egc-panel-title' }, T.fileHeading),
    el('ol', { className: 'egc-steps' }, ...T.fileSteps.map(step => el('li', {}, step))),
    el('p', { className: 'egc-hint' }, T.fileNote(limitMb)),
    el('label', { className: 'egc-label', attrs: { for: fileInput.id } }, T.fileLabel),
    fileInput,
  );

  const status = el('p', { className: 'egc-status', attrs: { role: 'status', 'aria-live': 'polite' } });
  const results = el('div', { className: 'egc-results' });

  root.replaceChildren(indexInfo, el('div', { className: 'egc-inputs' }, pastePanel, filePanel), status, results);

  function setBusy(value: boolean): void {
    busy = value;
    const disabled = value || !matcher;
    checkButton.disabled = disabled;
    clearButton.disabled = value;
    fileInput.disabled = disabled;
  }

  function showStatus(text: string, isError = false): void {
    status.textContent = text;
    status.classList.toggle('egc-error', isError);
  }

  // --- UA: Виведення результату. / EN: Rendering the result. ---
  function displayTitles(game: IndexGame): { main: string; other?: string } {
    const main = options.lang === 'en' ? (game.titleEn ?? game.title) : game.title;
    const other = options.lang === 'en' ? game.title : game.titleEn;
    return other && other !== main ? { main, other } : { main };
  }

  function renderGame(item: MatchedGame): HTMLLIElement {
    const { game } = item;
    const titles = displayTitles(game);
    const link = el(
      'a',
      {
        className: 'egc-game-title',
        title: T.openCard,
        attrs: {
          href: `${options.tableUrl}?game=${encodeURIComponent(game.slug)}`,
          target: '_blank',
          rel: 'noopener',
        },
      },
      titles.main,
    );
    const tags: HTMLElement[] = [];
    if (item.byTitle) tags.push(el('span', { className: 'egc-tag egc-tag-title', title: T.tagByTitleTitle }, T.tagByTitle));
    if (game.pending && (item.category === 'direct' || item.category === 'probable')) {
      tags.push(el('span', { className: 'egc-tag egc-tag-pending', title: T.tagPendingTitle }, T.tagPending));
    }
    const companies = [
      game.appId ? `App ID ${game.appId}` : '',
      game.developer ? `${T.developer}: ${game.developer}` : '',
      game.publisher ? `${T.publisher}: ${game.publisher}` : '',
    ].filter(Boolean);

    return el(
      'li',
      { className: 'egc-game egc-row', attrs: { 'data-sort': titles.main } },
      el('div', { className: 'egc-game-head' }, link, ...tags),
      titles.other ? el('div', { className: 'egc-game-alt' }, titles.other) : null,
      companies.length ? el('div', { className: 'egc-game-companies' }, companies.join(' · ')) : null,
    );
  }

  function renderCategory(category: Category, games: MatchedGame[]): HTMLElement {
    const sorted = [...games].sort((a, b) => collator.compare(displayTitles(a.game).main, displayTitles(b.game).main));
    const block = el(
      'details',
      { className: `egc-block egc-category egc-${category}` },
      el(
        'summary',
        { className: 'egc-block-head' },
        el('h3', { className: 'egc-category-title' }, `${T.categories[category]}: ${num(games.length)}`),
        el('p', { className: 'egc-category-note' }, T.categoryNotes[category]),
      ),
      el('ul', { className: 'egc-list' }, ...sorted.map(renderGame)),
    );
    block.open = true;
    return block;
  }

  /**
   * UA: Підпис гри зі списку «Немає в базі»: рядок вводу чи назва, а коли є App ID — і він («Назва · App ID 123»);
   *     рядок, що вже є App ID, показується як «App ID 123».
   * EN: The label of a game in the “Not in the database” list: the input line or title, plus the App ID when there is one
   *     (“Title · App ID 123”); a line that is itself an App ID is shown as “App ID 123”.
   */
  function notFoundText(item: InputItem): string {
    if (!item.appId) return item.label;
    const idText = `App ID ${item.appId}`;
    if (item.label === idText) return idText;
    if (item.label === item.appId) return idText;
    return `${item.label} · ${idText}`;
  }

  function renderNotFound(items: InputItem[]): HTMLElement {
    const sorted = items.map(item => notFoundText(item)).sort((a, b) => collator.compare(a, b));
    return el(
      'details',
      { className: 'egc-block egc-not-found' },
      el(
        'summary',
        { className: 'egc-block-head' },
        el('h3', { className: 'egc-category-title' }, T.notFoundHeading(num(items.length))),
        el('p', { className: 'egc-category-note' }, T.notFoundNote),
      ),
      el('ul', { className: 'egc-plain-list' }, ...sorted.map(text => el('li', { className: 'egc-row', attrs: { 'data-sort': text } }, text))),
    );
  }

  function render(result: MatchResult, total: number, extraNotes: string[]): void {
    const heading = el('h2', { className: 'egc-result-title', attrs: { tabindex: '-1' } }, T.resultHeading);
    const notes = [T.summary(num(total), num(result.matched.length), num(result.notFound.length)), ...extraNotes];
    const sections: HTMLElement[] = [];
    for (const category of CATEGORIES) {
      const games = result.matched.filter(m => m.category === category);
      if (games.length) sections.push(renderCategory(category, games));
    }
    const parts: Node[] = [heading, ...notes.map(note => el('p', { className: 'egc-summary' }, note))];
    if (!result.matched.length) parts.push(el('p', { className: 'egc-empty' }, T.noMatches));
    parts.push(...sections);
    if (result.notFound.length) parts.push(renderNotFound(result.notFound));
    results.replaceChildren(...parts);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
    options.onRender?.();
  }

  // --- UA: Дії користувача. / EN: User actions. ---
  checkButton.addEventListener('click', async () => {
    if (busy || !matcher) return;
    const parsed = parsePaste(textarea.value);
    if (!parsed.ok) {
      showStatus(T.tooManyLines(num(parsed.lines), num(parsed.limit)), true);
      return;
    }
    if (parsed.items.length === 0) {
      showStatus(T.emptyInput, true);
      return;
    }
    setBusy(true);
    showStatus(T.checking);
    await nextFrame();
    const extra = [
      parsed.skipped ? T.skipped(num(parsed.skipped)) : '',
      parsed.duplicates ? T.duplicates(num(parsed.duplicates)) : '',
    ].filter(Boolean);
    render(matcher.match(parsed.items), parsed.items.length, extra);
    showStatus('');
    setBusy(false);
  });

  clearButton.addEventListener('click', () => {
    if (busy) return;
    textarea.value = '';
    fileInput.value = '';
    results.replaceChildren();
    showStatus('');
    textarea.focus();
    options.onRender?.();
  });

  // UA: Подія `toggle` не спливає, тож її ловить фаза перехоплення. / EN: The `toggle` event does not bubble, so the capture phase catches it.
  results.addEventListener('toggle', () => options.onRender?.(), true);

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file || busy || !matcher) return;
    if (file.size > LIBRARY_FILE_SIZE_LIMIT) {
      fileInput.value = '';
      showStatus(T.fileTooLarge(limitMb), true);
      return;
    }
    setBusy(true);
    showStatus(T.reading);
    await nextFrame();
    let html: string;
    try {
      html = await file.text();
    } catch {
      fileInput.value = '';
      showStatus(T.fileReadFailed, true);
      setBusy(false);
      return;
    }
    const parsed = parseLibraryHtml(html);
    fileInput.value = '';
    if (!parsed.ok) {
      showStatus(T.libraryErrors[parsed.error], true);
      setBusy(false);
      return;
    }
    render(matcher.match(parsed.items), parsed.items.length, [T.sources[parsed.source]]);
    showStatus('');
    setBusy(false);
  });

  // --- UA: Завантаження індексу бази. / EN: Loading the database index. ---
  setBusy(false);
  fetch(options.indexUrl, { credentials: 'omit', cache: 'no-cache' })
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<unknown>;
    })
    .then(json => {
      const index = readIndex(json);
      matcher = createMatcher(index);
      const date = new Intl.DateTimeFormat(T.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
        .format(new Date(`${index.built}T00:00:00Z`));
      indexInfo.textContent = T.indexReady(num(index.games.length), date);
      setBusy(false);
    })
    .catch(() => {
      indexInfo.textContent = T.indexFailed;
      indexInfo.classList.add('egc-error');
    });
}
