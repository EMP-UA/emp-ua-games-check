/**
 * UA: Проміжна сторінка після входу через Steam і її скрипт. Сторінка не має вбудованих скриптів: дані лежать в
 *     елементі `<script type="application/json">` (не виконується), а окремий скрипт `/api/steam/handoff.js` з того самого
 *     сайту кладе їх у `sessionStorage` вкладки й відкриває сторінку перевірки. Політика CSP дозволяє лише цей скрипт.
 *     Без JavaScript сторінка показує посилання на перевірку.
 * EN: The intermediate page after a Steam sign-in and its script. The page has no inline scripts: the data sit in a
 *     `<script type="application/json">` element (never executed), and a separate script `/api/steam/handoff.js` from the
 *     same site puts them into the tab's `sessionStorage` and opens the check page. The CSP allows only that script.
 *     Without JavaScript the page shows a link to the check.
 */
import { STEAM_HANDOFF_KEY, type SteamHandoff } from '../../src/steamHandoff.ts';

export type Lang = 'uk' | 'en';

/** UA: Адреса сторінки перевірки мовою сторінки. / EN: The check page address in the page language. */
export function checkPath(lang: Lang): string {
  return lang === 'en' ? '/en/check/' : '/check/';
}

const TEXT = {
  uk: { title: 'Перевірка ігор', body: 'Відкриваємо перевірку…', link: 'Перейти до перевірки' },
  en: { title: 'Game check', body: 'Opening the check…', link: 'Go to the check' },
} as const;

/**
 * UA: JSON для вбудовування в HTML: `<` екрановано, тож рядок у даних не може закрити елемент.
 * EN: JSON for embedding in HTML: `<` is escaped, so a string in the data cannot close the element.
 */
export function embedJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

/** UA: HTML проміжної сторінки. / EN: The intermediate page HTML. */
export function handoffPage(lang: Lang, data: SteamHandoff): string {
  const t = TEXT[lang];
  const next = checkPath(lang);
  return `<!DOCTYPE html>
<html lang="${lang === 'en' ? 'en' : 'uk'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${t.title}</title>
</head>
<body>
<p>${t.body} <a id="egc-next" href="${next}">${t.link}</a></p>
<script type="application/json" id="egc-steam">${embedJson(data)}</script>
<script src="/api/steam/handoff.js"></script>
</body>
</html>
`;
}

/** UA: Скрипт проміжної сторінки. / EN: The intermediate page script. */
export const HANDOFF_SCRIPT = `(function () {
  var data = document.getElementById('egc-steam');
  var next = document.getElementById('egc-next');
  if (!data || !next) return;
  try { sessionStorage.setItem(${JSON.stringify(STEAM_HANDOFF_KEY)}, data.textContent || ''); } catch (e) { /* storage off */ }
  location.replace(next.getAttribute('href') || '/check/');
})();
`;
