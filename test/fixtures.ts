/**
 * UA: Синтетичні зразки для тестів: індекс бази й збережена сторінка бібліотеки Steam у тій самій структурі, що й
 *     справжні (див. src/library.ts), але з вигаданими іграми, App ID і SteamID. Справжні файли в репозиторій не
 *     потрапляють.
 * EN: Synthetic samples for the tests: a database index and a saved Steam library page with the same structure as the
 *     real ones (see src/library.ts), but with invented games, App IDs and SteamID. Real files never enter the
 *     repository.
 */

/** UA: Запис індексу у форматі `/check-index.json`. / EN: An index entry in the `/check-index.json` format. */
export interface RawIndexEntry {
  t: string;
  te?: string;
  id?: string;
  l?: string;
  d?: string;
  p?: string;
  q: string;
  u?: 1;
}

export function makeIndex(games: RawIndexEntry[], extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { v: 1, built: '2026-01-01', count: games.length, games, ...extra };
}

/** UA: Типовий індекс із усіма категоріями виводу. / EN: A typical index covering every output category. */
export const SAMPLE_INDEX = makeIndex([
  { t: 'Alpha Quest™', id: '1001', l: 'direct', d: 'Alpha Studio', p: 'Big Publisher', q: 'alpha-quest' },
  { t: 'Beta Run', id: '1002', l: 'probable', d: 'Beta Team', p: 'Beta Team', q: 'beta-run', u: 1 },
  { t: 'Gamma: The Return', id: '1003', l: 'none', d: 'Gamma Works', p: 'Gamma Works', q: 'gamma-the-return' },
  { t: 'Delta Force Field', id: '1004', l: 'none', d: 'Delta', p: 'Delta', q: 'delta-force-field', u: 1 },
  { t: 'Epsilon', id: '1005', d: 'Epsilon Dev', p: 'Epsilon Pub', q: 'epsilon' },
  { t: 'Зета: Легенда', te: 'Zeta: Legend', id: '1006', l: 'probable', d: 'Zeta', p: 'Zeta', q: 'zeta-legend' },
  { t: 'Eta Online', l: 'direct', d: 'Eta Corp', p: 'Eta Corp', q: 'eta-online' },
  { t: 'Theta Classic', id: '1008', l: 'direct', d: 'Theta', p: 'Theta', q: 'theta-classic-2004' },
  { t: 'Theta Classic', id: '1009', l: 'none', d: 'Theta', p: 'Theta', q: 'theta-classic-2017' },
]);

/** UA: Службовий каталог у форматі `/check-catalog.json`. / EN: A service catalogue in the `/check-catalog.json` format. */
export function makeCatalog(c: unknown[], games: unknown[], extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { v: 2, built: '2026-01-02', updated: '2026-01-01', count: games.length, c, games, ...extra };
}

/**
 * UA: Типовий каталог: компанії з усіма рівнями, без позиції, з фільтром таблиці й без нього; ігри з App ID, яких немає
 *     в SAMPLE_INDEX (крім 2008 — гри, що збігається назвою з грою бази «Theta Classic»).
 * EN: A typical catalogue: companies with every level, without a stance, with and without a table filter; games with App IDs
 *     absent from SAMPLE_INDEX (except 2008 — a game sharing its title with the database game “Theta Classic”).
 */
export const SAMPLE_CATALOG = makeCatalog(
  [
    { n: 'Omega Corp', l: 'direct', f: 'dev=Omega Corp' },
    { n: 'Sigma Games', l: 'probable', f: 'pub=Sigma Games' },
    { n: 'Kappa Indie' },
    { n: 'Lambda Pub', l: 'none' },
  ],
  [
    { id: '2001', t: 'Omega Strike', l: 'direct', d: [0], p: [0] },
    { id: '2002', t: 'Kappa Tales', l: 'probable', d: [2], p: [1] },
    { id: '2003', t: 'Lambda Garden', l: 'none', d: [2], p: [3] },
    { id: '2008', t: 'Theta Classic', l: 'probable', d: [2], p: [1] },
    { id: '2010', t: 'Lambda Solo', l: 'none', d: [3], p: [3] },
  ],
);

/** UA: Запис бібліотеки у форматі запиту `OwnedGames`. / EN: A library record in the `OwnedGames` query format. */
export interface RawLibraryGame {
  appid: unknown;
  name?: unknown;
}

/**
 * UA: Будує HTML збереженої сторінки бібліотеки. `queries` — увесь масив запитів (для перевірки змінених форматів);
 *     за замовчуванням — кілька сторонніх запитів і запит `OwnedGames` зі списком `games`.
 * EN: Builds the HTML of a saved library page. `queries` is the whole query array (for testing changed formats);
 *     by default — a few unrelated queries and an `OwnedGames` query holding `games`.
 */
export function makeLibraryHtml(games: RawLibraryGame[], queries?: unknown[]): string {
  const steamId = '70000000000000000';
  const allQueries = queries ?? [
    { queryKey: ['AOWarningCookie'], state: { data: null, status: 'success' } },
    { queryKey: ['PlayerLinkDetails', steamId], state: { data: { a: 1 }, status: 'success' } },
    {
      queryKey: ['OwnedGames', steamId, 'english'],
      state: {
        status: 'success',
        data: games.map(g => ({ ...g, playtime_forever: 42, rtime_last_played: 1700000000, family_shared: false })),
      },
    },
    { queryKey: ['FollowedGamesList', steamId], state: { data: [{ appid: 9999 }], status: 'success' } },
  ];
  const pageData = {
    route: '/id/:vanityurl/games',
    loaderData: [JSON.stringify({ steamid: steamId })],
    renderContext: {
      localizationSettings: { languages: [] },
      queryData: JSON.stringify({ mutations: [], queries: allQueries }),
    },
  };
  return [
    '<!DOCTYPE html><html><head><title>Games</title>',
    '<script>var unrelated = "</div>";</script></head><body>',
    '<div id="root"><a href="/app/5555">Not a data element</a></div>',
    `<script type="application/json" id="valve-ssr-data" nonce="00000000-0000-0000-0000-000000000000">${JSON.stringify(pageData)}</script>`,
    '<script nonce="00000000-0000-0000-0000-000000000000">(()=>{const e=document.getElementById("valve-ssr-data");})()</script>',
    '</body></html>',
  ].join('\n');
}

/**
 * UA: Будує HTML збереженої сторінки списку бажаного: запит `WishlistSortedFiltered` з App ID і запити `StoreItem` з
 *     назвами для перших `named` ігор, як на справжній сторінці.
 * EN: Builds the HTML of a saved wishlist page: a `WishlistSortedFiltered` query with App IDs and `StoreItem` queries
 *     with titles for the first `named` games, as on the real page.
 */
export function makeWishlistHtml(games: { appid: number; name: string }[], named: number): string {
  const steamId = '70000000000000000';
  const queries: unknown[] = [
    { queryKey: ['wishlistitemcount', steamId, null], state: { data: games.length, status: 'success' } },
    {
      queryKey: ['WishlistSortedFiltered', steamId, 3, {}, null],
      state: {
        status: 'success',
        data: { steamid: steamId, items: games.map((g, i) => ({ appid: g.appid, priority: i, date_added: 1700000000, category_ids: [] })) },
      },
    },
    ...games.slice(0, named).flatMap(g => [
      { queryKey: ['StoreItem', `app_${g.appid}`, 'default_info'], state: { data: { item_type: 0, id: g.appid, appid: g.appid, name: g.name }, status: 'success' } },
      { queryKey: ['StoreItem', `app_${g.appid}`, 'include_assets'], state: { data: { header: 'header.jpg' }, status: 'success' } },
    ]),
  ];
  return makeLibraryHtml([], queries).replace('/id/:vanityurl/games', '/wishlist/id/:vanityurl/');
}
