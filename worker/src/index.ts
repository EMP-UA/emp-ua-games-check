/**
 * UA: Worker входу через Steam для сторінки перевірки на games.emp-ua.com (маршрут `games.emp-ua.com/api/*`).
 *     Адреси:
 *     - `GET /api/steam/login?lang=uk|en` — перехід на сторінку входу Steam;
 *     - `GET /api/steam/callback?lang=uk|en` — повернення зі Steam: перевірка входу (openid.ts), один виклик
 *       `GetOwnedGames` (steam.ts), проміжна сторінка з результатом (handoff.ts);
 *     - `GET /api/steam/handoff.js` — скрипт проміжної сторінки;
 *     - `GET /api/checks` — кількість виконаних перевірок (`{ "checks": N }`): число кешується на краю Cloudflare до
 *       5 хвилин, а браузер відповідь не кешує (`no-store`), тож відвідувачі бачать одне спільне число;
 *     - `POST /api/checks` — позначка «перевірку виконано» без жодних даних (лише з цього ж сайту).
 *     Приватність: Worker не зберігає ні SteamID, ні список ігор, не ставить cookies і не пише їх у журнали.
 *     Захист ключа: виклик Steam Web API лише після підтвердженого Steam входу; добова межа на весь сайт (`DAILY_LIMIT`,
 *     state.ts); обмеження частоти запитів — правилом WAF у налаштуваннях Cloudflare.
 *     Налаштування Worker (Cloudflare → Workers & Pages → цей Worker → Settings → Variables and Secrets):
 *     секрет `STEAM_API_KEY`; змінні `SITE_ORIGIN` і `DAILY_LIMIT` задано у wrangler.jsonc.
 * EN: The Steam sign-in Worker for the check page on games.emp-ua.com (route `games.emp-ua.com/api/*`).
 *     Addresses:
 *     - `GET /api/steam/login?lang=uk|en` — the redirect to Steam's sign-in page;
 *     - `GET /api/steam/callback?lang=uk|en` — the return from Steam: sign-in verification (openid.ts), one
 *       `GetOwnedGames` call (steam.ts), the intermediate page with the result (handoff.ts);
 *     - `GET /api/steam/handoff.js` — the intermediate page script;
 *     - `GET /api/checks` — the number of checks performed (`{ "checks": N }`): the number is cached at the Cloudflare
 *       edge for up to 5 minutes, while browsers do not cache the answer (`no-store`), so visitors see one shared number;
 *     - `POST /api/checks` — a “check performed” mark carrying no data (from this same site only).
 *     Privacy: the Worker stores neither the SteamID nor the game list, sets no cookies and never logs them.
 *     Key protection: the Steam Web API is called only after a sign-in confirmed by Steam; a site-wide daily cap
 *     (`DAILY_LIMIT`, state.ts); request-rate limiting is a WAF rule in the Cloudflare settings.
 *     Worker settings (Cloudflare → Workers & Pages → this Worker → Settings → Variables and Secrets):
 *     the `STEAM_API_KEY` secret; the `SITE_ORIGIN` and `DAILY_LIMIT` variables are set in wrangler.jsonc.
 */
import { STEAM_HANDOFF_VERSION, type SteamHandoff, type SteamHandoffError } from '../../src/steamHandoff.ts';
import type { SiteState } from './state.ts';
import { HANDOFF_SCRIPT, handoffPage, type Lang } from './handoff.ts';
import { steamLoginUrl, verifySteamAnswer } from './openid.ts';
import { fetchOwnedGames } from './steam.ts';

export { SiteState } from './state.ts';

interface Env {
  STEAM_API_KEY?: string;
  SITE_ORIGIN: string;
  DAILY_LIMIT: string;
  SITE_STATE: DurableObjectNamespace<SiteState>;
}

/** UA: Спільні заголовки безпеки. / EN: Shared security headers. */
const SECURITY_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

const PAGE_CSP = "default-src 'none'; script-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

function html(body: string): Response {
  return new Response(body, {
    headers: { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': PAGE_CSP },
  });
}

function text(body: string, status: number): Response {
  return new Response(body, { status, headers: { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' } });
}

function failure(lang: Lang, error: SteamHandoffError): Response {
  return html(handoffPage(lang, { v: STEAM_HANDOFF_VERSION, ok: false, error }));
}

/** UA: Поточна доба за UTC (РРРР-ММ-ДД). / EN: The current UTC day (YYYY-MM-DD). */
function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function dailyLimit(env: Env): number {
  const n = Number.parseInt(env.DAILY_LIMIT, 10);
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

function state(env: Env): DurableObjectStub<SiteState> {
  return env.SITE_STATE.get(env.SITE_STATE.idFromName('site'));
}

function json(body: unknown, cacheControl = 'no-store'): Response {
  return new Response(JSON.stringify(body), {
    headers: { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cacheControl },
  });
}

/** UA: Тривалість кешу лічильника на краю, секунди. / EN: The counter's edge-cache lifetime, seconds. */
const CHECKS_CACHE_S = 300;

/**
 * UA: Позначку перевірки приймає лише запит зі сторінки цього ж сайту (заголовки `Origin` і `Sec-Fetch-Site`).
 * EN: A check mark is accepted only from a page of this same site (the `Origin` and `Sec-Fetch-Site` headers).
 */
function fromOwnPage(request: Request, origin: string): boolean {
  const site = request.headers.get('Sec-Fetch-Site');
  return request.headers.get('Origin') === origin && (site === null || site === 'same-origin');
}

async function handleChecks(request: Request, env: Env, origin: string, ctx: ExecutionContext): Promise<Response> {
  if (request.method === 'POST') {
    if (!fromOwnPage(request, origin)) return text('Forbidden', 403);
    await state(env).addCheck();
    return new Response(null, { status: 204, headers: SECURITY_HEADERS });
  }
  // UA: Копія для кешу краю має строк життя; відповідь браузерові — завжди `no-store`, щоб браузер не тримав старе число.
  // EN: The edge-cache copy has a lifetime; the answer to the browser is always `no-store`, so it never keeps a stale number.
  const cache = caches.default;
  const key = new Request(`${origin}/api/checks`);
  const cached = await cache.match(key);
  if (cached) return json(await cached.json());
  const body = { checks: await state(env).checks() };
  ctx.waitUntil(cache.put(key, json(body, `public, max-age=${CHECKS_CACHE_S}`)));
  return json(body);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const origin = env.SITE_ORIGIN.replace(/\/+$/, '');

    if (url.pathname === '/api/checks' && (request.method === 'GET' || request.method === 'POST')) {
      return handleChecks(request, env, origin, ctx);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return text('Method Not Allowed', 405);

    const lang: Lang = url.searchParams.get('lang') === 'en' ? 'en' : 'uk';
    const callback = (l: Lang) => `${origin}/api/steam/callback?lang=${l}`;

    switch (url.pathname) {
      case '/api/steam/handoff.js':
        return new Response(HANDOFF_SCRIPT, {
          headers: { ...SECURITY_HEADERS, 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
        });

      case '/api/steam/login': {
        if (!env.STEAM_API_KEY) {
          console.error('[steam] STEAM_API_KEY не задано / not set');
          return failure(lang, 'unavailable');
        }
        const limit = dailyLimit(env);
        if (limit === 0 || !(await state(env).peekSignIn(utcDay(), limit))) return failure(lang, 'limit');
        return new Response(null, {
          status: 302,
          headers: { ...SECURITY_HEADERS, Location: steamLoginUrl(callback(lang), `${origin}/`) },
        });
      }

      case '/api/steam/callback': {
        const verified = await verifySteamAnswer(url.searchParams, [callback('uk'), callback('en')]);
        if (!verified.ok) return failure(lang, verified.reason);
        if (!env.STEAM_API_KEY) {
          console.error('[steam] STEAM_API_KEY не задано / not set');
          return failure(lang, 'unavailable');
        }
        const limit = dailyLimit(env);
        if (limit === 0 || !(await state(env).takeSignIn(utcDay(), limit))) return failure(lang, 'limit');

        const owned = await fetchOwnedGames(env.STEAM_API_KEY, verified.steamId);
        const data: SteamHandoff = owned.ok
          ? { v: STEAM_HANDOFF_VERSION, ok: true, games: owned.games }
          : { v: STEAM_HANDOFF_VERSION, ok: false, error: owned.reason };
        return html(handoffPage(lang, data));
      }

      default:
        return text('Not Found', 404);
    }
  },
};
