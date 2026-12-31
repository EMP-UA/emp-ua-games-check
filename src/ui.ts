/**
 * UA: Інтерфейс перевірки в браузері: форма вставки, вибір файлу бібліотеки й виведення результату.
 *     `mountCheck` будує інтерфейс усередині переданого елемента; вигляд задає сторінка сайту (класи `egc-*`).
 *     Безпека й приватність:
 *     - мережеві запити — лише завантаження індексу бази з адреси `indexUrl` і, коли у списку є ігри поза базою,
 *       службового каталогу з адреси `catalog.url` (обидва — статичні файли того самого сайту; жодних даних користувача
 *       в запитах немає);
 *     - список користувача й файл обробляються лише в пам'яті сторінки й нікуди не надсилаються;
 *     - вхід через Steam (параметр `steam`) — звичайний перехід за посиланням на Worker сайту; після входу список
 *       бібліотеки приходить через `sessionStorage` вкладки (steamHandoff.ts) і відразу звідти видаляється;
 *     - лічильник (параметр `counter`): сторінка читає кількість виконаних перевірок, а після кожної перевірки надсилає
 *       порожній запит POST — лише позначку «перевірку виконано», без списку, App ID чи SteamID;
 *     - нічого не зберігається (ні localStorage, ні cookies);
 *     - будь-який текст (ввід, назви з файлу, дані індексу) виводиться лише через `textContent`, ніколи як HTML;
 *     - зовнішніх посилань у результаті немає: назва гри веде лише на її картку в таблиці бази, а компанія з
 *       ширшої перевірки — на таблицю бази з фільтром за цією компанією.
 * EN: The in-browser check interface: the paste form, the library file picker and the result output.
 *     `mountCheck` builds the interface inside the given element; the site page provides the look (`egc-*` classes).
 *     Security and privacy:
 *     - the only network requests load the database index from `indexUrl` and, when the list holds games outside the
 *       database, the service catalogue from `catalog.url` (both are static files on the same site; the requests carry
 *       no user data);
 *     - the user's list and file are processed in page memory only and sent nowhere;
 *     - the Steam sign-in (the `steam` option) is a plain link navigation to the site's Worker; after the sign-in the
 *       library list arrives through the tab's `sessionStorage` (steamHandoff.ts) and is deleted from there at once;
 *     - the counter (the `counter` option): the page reads the number of checks performed and after every check sends an
 *       empty POST request — only a “check performed” mark, with no list, App IDs or SteamID;
 *     - nothing is stored (no localStorage, no cookies);
 *     - all text (input, titles from the file, index data) is rendered through `textContent` only, never as HTML;
 *     - the result holds no external links: a game title leads only to its card in the database table, and a company
 *       from the wider check leads to the database table filtered by that company.
 */
import { CATALOG_CATEGORIES, createCatalogMatcher, readCatalog } from './catalog.ts';
import type { CatalogCategory, CatalogCompany, CatalogMatch, CatalogMatcher, CatalogMatchResult } from './catalog.ts';
import { readIndex } from './gameIndex.ts';
import type { IndexGame } from './gameIndex.ts';
import type { InputItem } from './input.ts';
import { LIBRARY_FILE_SIZE_LIMIT, parseLibraryHtml } from './library.ts';
import { CATEGORIES, createMatcher } from './match.ts';
import type { Category, MatchedGame, MatchResult, Matcher } from './match.ts';
import { parsePaste, PASTE_LINE_LIMIT } from './paste.ts';
import { takeSteamHandoff } from './steamHandoff.ts';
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
   * UA: Службовий каталог для ширшої перевірки (див. catalog.ts): адреса на тому самому сайті (напр. `/check-catalog.json`),
   *     кількість оцінених ігор (`count`), кількість ігор без оцінки з офіційною українською (`unassessed`) і дата каталогу
   *     (РРРР-ММ-ДД) — для пояснень. Без цього параметра ширшої перевірки немає.
   * EN: The service catalogue for the wider check (see catalog.ts): its address on the same site (e.g. `/check-catalog.json`),
   *     the number of assessed games (`count`), the number of unassessed games with official Ukrainian (`unassessed`) and
   *     the catalogue date (YYYY-MM-DD) — for the explanations. Without it there is no wider check.
   */
  catalog?: { url: string; count: number; unassessed?: number; updated: string };
  /**
   * UA: Вхід через Steam (Worker сайту, див. worker/): `loginUrl` — адреса входу з мовою (напр. `/api/steam/login?lang=uk`),
   *     `buttonImage` — офіційне зображення кнопки «Sign in through Steam» на тому самому сайті (без нього — текстова
   *     кнопка). Без цього параметра входу через Steam немає.
   * EN: Sign-in through Steam (the site's Worker, see worker/): `loginUrl` is the sign-in address with the language
   *     (e.g. `/api/steam/login?lang=en`), `buttonImage` is the official “Sign in through Steam” button image on the same
   *     site (without it, a text button). Without this option there is no Steam sign-in.
   */
  steam?: { loginUrl: string; buttonImage?: string };
  /**
   * UA: Лічильник виконаних перевірок: адреса на тому самому сайті (напр. `/api/checks`). `GET` повертає `{ "checks": N }`,
   *     порожній `POST` додає одну перевірку. Без цього параметра лічильника немає.
   * EN: The checks-performed counter: its address on the same site (e.g. `/api/checks`). `GET` returns `{ "checks": N }`,
   *     an empty `POST` adds one check. Without this option there is no counter.
   */
  counter?: { url: string };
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
  let catalogMatcher: Promise<CatalogMatcher | undefined> | undefined;
  let busy = false;
  const dateFormat = new Intl.DateTimeFormat(T.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const formatDate = (iso: string) => dateFormat.format(new Date(`${iso}T00:00:00Z`));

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

  let steamPanel: HTMLElement | null = null;
  if (options.steam) {
    const image = options.steam.buttonImage;
    const login = el(
      'a',
      { className: image ? 'egc-steam-login' : 'egc-button egc-primary egc-steam-login', attrs: { href: options.steam.loginUrl } },
      image ? el('img', { attrs: { src: image, alt: T.steamButton } }) : T.steamButton,
    );
    steamPanel = el(
      'section',
      { className: 'egc-panel egc-panel-steam' },
      el('h2', { className: 'egc-panel-title' }, T.steamHeading),
      el('p', { className: 'egc-hint' }, T.steamNote),
      el(
        'div',
        { className: 'egc-note' },
        el('p', { className: 'egc-note-title' }, T.steamLimitsHeading),
        el('ul', { className: 'egc-note-list' }, ...T.steamLimits.map(item => el('li', {}, item))),
        el('p', {}, T.steamFull),
      ),
      el('div', { className: 'egc-actions' }, login),
    );
  }

  // UA: Список після входу через Steam забирається відразу, ще до завантаження бази. / EN: The list after a Steam sign-in is taken at once, before the database loads.
  const steamHandoff = options.steam ? takeSteamHandoff() : undefined;

  const counterLine = el('p', { className: 'egc-counter' });
  counterLine.hidden = true;
  let checksDone: number | undefined;
  function showChecks(n: number): void {
    checksDone = n;
    counterLine.textContent = T.checksDone(num(n));
    counterLine.hidden = false;
  }

  root.replaceChildren(
    indexInfo,
    el('div', { className: 'egc-inputs' }, steamPanel, pastePanel, filePanel),
    status,
    results,
    counterLine,
  );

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

  function renderNotFound(items: InputItem[], afterCatalog: boolean): HTMLElement {
    const sorted = items.map(item => notFoundText(item)).sort((a, b) => collator.compare(a, b));
    return el(
      'details',
      { className: 'egc-block egc-not-found' },
      el(
        'summary',
        { className: 'egc-block-head' },
        el('h3', { className: 'egc-category-title' }, (afterCatalog ? T.notFoundWiderHeading : T.notFoundHeading)(num(items.length))),
        el('p', { className: 'egc-category-note' }, afterCatalog ? T.notFoundWiderNote : T.notFoundNote),
      ),
      el('ul', { className: 'egc-plain-list' }, ...sorted.map(text => el('li', { className: 'egc-row', attrs: { 'data-sort': text } }, text))),
    );
  }

  /**
   * UA: Компанія з ширшої перевірки: назва (посилання на таблицю бази з фільтром, коли там є ігри компанії чи її дочірніх
   *     компаній) і її рівень.
   * EN: A company from the wider check: its name (a link to the database table filter when the table holds games of the
   *     company or its subsidiaries) and its level.
   */
  function renderCompany(company: CatalogCompany): Node[] {
    const name = company.filter
      ? el(
          'a',
          {
            className: 'egc-company',
            title: company.filter.key === 'co' ? T.openCompanyGroup : T.openCompany,
            attrs: {
              href: `${options.tableUrl}?${company.filter.key}=${encodeURIComponent(company.filter.value)}`,
              target: '_blank',
              rel: 'noopener',
            },
          },
          company.name,
        )
      : el('span', { className: 'egc-company' }, company.name);
    const level = company.links ? T.companyLinks[company.links] : T.companyNotResearched;
    return [name, document.createTextNode(` (${level})`)];
  }

  function renderCompanyRole(label: string, companies: CatalogCompany[]): HTMLElement {
    if (!companies.length) return el('span', { className: 'egc-company-role' }, `${label}: ${T.companyNotListed}`);
    const parts: Node[] = [document.createTextNode(`${label}: `)];
    companies.forEach((company, i) => {
      if (i > 0) parts.push(document.createTextNode(', '));
      parts.push(...renderCompany(company));
    });
    return el('span', { className: 'egc-company-role' }, ...parts);
  }

  /**
   * UA: Назви гри каталогу: мовою сторінки — основна, інша — під нею. / EN: A catalogue game's titles: the one in the page
   *     language is the main one, the other goes below it.
   */
  function catalogTitles(game: CatalogMatch['game']): { main: string; other?: string } {
    return options.lang === 'uk' && game.titleUk ? { main: game.titleUk, other: game.title } : { main: game.title, other: game.titleUk };
  }

  function renderCatalogGame(item: CatalogMatch): HTMLLIElement {
    const { game } = item;
    const titles = catalogTitles(game);
    const tags: HTMLElement[] = [];
    if (item.byTitle) tags.push(el('span', { className: 'egc-tag egc-tag-title', title: T.tagByTitleTitle }, T.tagByTitle));
    const roles = [renderCompanyRole(T.developer, game.developers), renderCompanyRole(T.publisher, game.publishers)];
    const line: Child[] = [`App ID ${game.appId}`];
    for (const role of roles) line.push(' · ', role);
    return el(
      'li',
      { className: 'egc-game egc-row', attrs: { 'data-sort': titles.main } },
      el('div', { className: 'egc-game-head' }, el('span', { className: 'egc-game-title' }, titles.main), ...tags),
      titles.other ? el('div', { className: 'egc-game-alt' }, titles.other) : null,
      el('div', { className: 'egc-game-companies' }, ...line),
      game.ownerRaised ? el('div', { className: 'egc-game-note' }, T.catalogOwnerRaised(game.ownerRaised.name)) : null,
    );
  }

  function renderCatalogCategory(category: CatalogCategory, games: CatalogMatch[]): HTMLElement {
    const sorted = [...games].sort((a, b) => collator.compare(catalogTitles(a.game).main, catalogTitles(b.game).main));
    const block = el(
      'details',
      { className: `egc-block egc-category egc-wider egc-${category}` },
      el(
        'summary',
        { className: 'egc-block-head' },
        el('h3', { className: 'egc-category-title' }, T.catalogBlock(T.catalogCategories[category], num(games.length))),
        el('p', { className: 'egc-category-note' }, T.catalogCategoryNotes[category]),
      ),
      el('ul', { className: 'egc-list' }, ...sorted.map(renderCatalogGame)),
    );
    block.open = true;
    return block;
  }

  /**
   * UA: Результат ширшої перевірки: `undefined` — її не виконували (немає каталогу чи ігор поза базою), `null` — каталог
   *     не завантажився.
   * EN: The wider check result: `undefined` — it was not run (no catalogue or no games outside the database), `null` — the
   *     catalogue failed to load.
   */
  type Wider = CatalogMatchResult | null | undefined;

  function render(result: MatchResult, total: number, extraNotes: string[], wider: Wider): void {
    const heading = el('h2', { className: 'egc-result-title', attrs: { tabindex: '-1' } }, T.resultHeading);
    const notes = [T.summary(num(total), num(result.matched.length), num(result.notFound.length)), ...extraNotes];
    if (wider) {
      notes.push(T.catalogSummary(num(wider.matched.length - wider.counts.new)));
      if (wider.counts.new) notes.push(T.catalogNewSummary(num(wider.counts.new)));
    }
    if (wider === null) notes.push(T.catalogFailed);
    const sections: HTMLElement[] = [];
    for (const category of CATEGORIES) {
      const games = result.matched.filter(m => m.category === category);
      if (games.length) sections.push(renderCategory(category, games));
    }
    const parts: Node[] = [heading, ...notes.map(note => el('p', { className: 'egc-summary' }, note))];
    if (!result.matched.length) parts.push(el('p', { className: 'egc-empty' }, T.noMatches));
    parts.push(...sections);
    if (wider && wider.matched.length && options.catalog) {
      parts.push(
        el(
          'div',
          { className: 'egc-wider-intro' },
          el('h3', { className: 'egc-wider-title' }, T.catalogHeading),
          el('p', { className: 'egc-category-note' }, T.catalogNote(num(options.catalog.count), formatDate(options.catalog.updated), options.catalog.unassessed ? num(options.catalog.unassessed) : undefined)),
        ),
      );
      for (const category of CATALOG_CATEGORIES) {
        const games = wider.matched.filter(m => m.category === category);
        if (games.length) parts.push(renderCatalogCategory(category, games));
      }
    }
    if (wider) {
      if (wider.notFound.length) parts.push(renderNotFound(wider.notFound, true));
    } else if (result.notFound.length) {
      parts.push(renderNotFound(result.notFound, false));
    }
    results.replaceChildren(...parts);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
    options.onRender?.();
  }

  /**
   * UA: Завантажує службовий каталог один раз за відвідування сторінки (лише коли він уперше знадобився);
   *     `undefined` — каталог не завантажився чи має невідомий формат.
   * EN: Loads the service catalogue once per page visit (only when it is first needed); `undefined` — the catalogue failed
   *     to load or has an unknown format.
   */
  function loadCatalog(): Promise<CatalogMatcher | undefined> {
    const url = options.catalog?.url;
    if (!url) return Promise.resolve(undefined);
    catalogMatcher ??= fetch(url, { credentials: 'omit', cache: 'no-cache' })
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<unknown>;
      })
      .then(json => createCatalogMatcher(readCatalog(json)))
      .catch(() => {
        catalogMatcher = undefined;
        return undefined;
      });
    return catalogMatcher;
  }

  /** UA: Звірка з базою, а для ігор поза базою — ширша перевірка за каталогом. / EN: Matching against the database, then the wider check by the catalogue for games outside it. */
  async function check(active: Matcher, items: InputItem[], extraNotes: string[]): Promise<void> {
    const result = active.match(items);
    let wider: Wider;
    if (options.catalog && result.notFound.length) {
      showStatus(T.catalogLoading);
      const loaded = await loadCatalog();
      wider = loaded ? loaded.match(result.notFound) : null;
    }
    render(result, items.length, extraNotes, wider);
    markCheckDone();
  }

  /** UA: Позначка «перевірку виконано»: порожній запит, помилки не впливають на результат. / EN: The “check performed” mark: an empty request; errors never affect the result. */
  function markCheckDone(): void {
    if (!options.counter) return;
    fetch(options.counter.url, { method: 'POST', credentials: 'omit', keepalive: true })
      .then(response => {
        if (response.ok && checksDone !== undefined) showChecks(checksDone + 1);
      })
      .catch(() => undefined);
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
    await check(matcher, parsed.items, extra);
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
    await check(matcher, parsed.items, [T.sources[parsed.source]]);
    showStatus('');
    setBusy(false);
  });

  // --- UA: Лічильник перевірок. / EN: The checks counter. ---
  if (options.counter) {
    fetch(options.counter.url, { credentials: 'omit', cache: 'no-store' })
      .then(response => (response.ok ? (response.json() as Promise<unknown>) : undefined))
      .then(data => {
        const n = (data as { checks?: unknown } | undefined)?.checks;
        if (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0) showChecks(n);
      })
      .catch(() => undefined);
  }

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
      const date = formatDate(index.built);
      indexInfo.textContent = options.catalog
        ? T.indexReadyCatalog(num(index.games.length), date, num(options.catalog.count), options.catalog.unassessed ? num(options.catalog.unassessed) : undefined)
        : T.indexReady(num(index.games.length), date);
      setBusy(false);
      if (steamHandoff) void checkSteamHandoff(matcher, steamHandoff);
    })
    .catch(() => {
      indexInfo.textContent = T.indexFailed;
      indexInfo.classList.add('egc-error');
    });

  /** UA: Перевірка списку, отриманого після входу через Steam. / EN: Checking the list received after a Steam sign-in. */
  async function checkSteamHandoff(active: Matcher, handoff: NonNullable<typeof steamHandoff>): Promise<void> {
    if (!handoff.ok) {
      showStatus(T.steamErrors[handoff.error], true);
      return;
    }
    setBusy(true);
    showStatus(T.checking);
    await nextFrame();
    await check(active, handoff.items, [T.steamSource]);
    showStatus('');
    setBusy(false);
  }
}
